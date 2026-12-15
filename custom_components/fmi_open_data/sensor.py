import logging
from datetime import datetime
from typing import Any

from homeassistant.components.sensor import RestoreSensor, SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.const import MATCH_ALL, UnitOfLength
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_track_point_in_utc_time, async_track_time_change
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .cap import highest_level
from .const import (
    ATTRIBUTION,
    CONF_FORECAST_HOURS,
    CONF_FORECAST_PAST_HOURS,
    CONF_FORECAST_STEP,
    CONF_LABEL,
    CONF_LANG,
    CONF_LOCATION,
    CONF_PARAMETER,
    CONF_QUERY_ID,
    CONF_TARGET,
    CONF_TARGET_TYPE,
    CONF_WARNING_TYPES,
    NORMAL,
    WARNING_LEVELS,
)
from .icons import parameter_kind
from .lightning import FMILightningCoordinator
from .normals import FMINormalCoordinator
from .query_coordinator import FMIQueryCoordinator
from .units import async_relabel_statistics, sensor_class, state_class
from .warning_coordinator import FMIWarningsCoordinator
from .warning_map import FMIWarningMapCoordinator, feed_attributes

_LOGGER = logging.getLogger(__name__)

ATTR_LATITUDE = "latitude"
ATTR_LONGITUDE = "longitude"
ATTR_QUERY_ID = "query_id"
ATTR_PARAMETER = "parameter"
ATTR_FORECAST = "forecast"
ATTR_TIME = "time"
ATTR_VALUE = "value"
ATTR_LABEL = "label"
ATTR_LANGUAGE = "language"
ATTR_LOCATION_TYPE = "location_type"
ATTR_LOCATION_ID = "location_id"
ATTR_FORECAST_HOURS = "forecast_hours"
ATTR_FORECAST_PAST_HOURS = "forecast_past_hours"
ATTR_FORECAST_STEP = "forecast_step"
ATTR_NO_DATA_ISSUE = "no_data_issue"
ATTR_NO_DATA_ISSUE_HOURS = "no_data_issue_hours"
ATTR_RADIUS = "radius"
ATTR_WARNING_TYPES = "warning_types"
ATTR_ACTIVE_WARNINGS = "active_warnings"
ATTR_WARNINGS = "warnings"
ATTR_NORMAL = "normal"


def get_config_attributes(coordinator: FMIQueryCoordinator) -> dict:
    data = coordinator.measurement
    attributes = {
        ATTR_LABEL: data.get(CONF_LABEL),
        ATTR_LANGUAGE: data.get(CONF_LANG),
        ATTR_QUERY_ID: data.get(CONF_QUERY_ID),
        ATTR_PARAMETER: data.get(CONF_PARAMETER),
        ATTR_LOCATION_TYPE: data.get(CONF_TARGET_TYPE),
        ATTR_LOCATION_ID: data.get(CONF_TARGET),
        ATTR_NO_DATA_ISSUE: coordinator.issue_enabled,
        ATTR_NO_DATA_ISSUE_HOURS: coordinator.stale_after_hours,
    }

    if "::forecast" in str(data.get(CONF_QUERY_ID)):
        attributes[ATTR_FORECAST_HOURS] = data.get(CONF_FORECAST_HOURS)
        attributes[ATTR_FORECAST_PAST_HOURS] = data.get(CONF_FORECAST_PAST_HOURS)
        attributes[ATTR_FORECAST_STEP] = data.get(CONF_FORECAST_STEP)

    return attributes


def get_warnings_config_attributes(coordinator: FMIWarningsCoordinator) -> dict:
    data = coordinator.subentry.data
    location = data[CONF_LOCATION]
    return {
        ATTR_LABEL: data.get(CONF_LABEL),
        ATTR_LANGUAGE: coordinator.config_entry.data[CONF_LANG],
        ATTR_LATITUDE: location.get("latitude"),
        ATTR_LONGITUDE: location.get("longitude"),
        ATTR_RADIUS: location.get("radius") or 0,
        ATTR_WARNING_TYPES: data.get(CONF_WARNING_TYPES),
    }


async def async_setup_entry(hass: HomeAssistant, entry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    for coordinator in entry.runtime_data.coordinators:
        if isinstance(coordinator, FMILightningCoordinator):
            async_add_entities(
                [FMINearestLightningSensor(coordinator), FMILightningCountSensor(coordinator), FMILatestLightningSensor(coordinator)],
                config_subentry_id=coordinator.subentry.subentry_id,
            )
            continue
        if isinstance(coordinator, FMINormalCoordinator):
            _add_normal_when_read(entry, coordinator, async_add_entities)
            continue
        if isinstance(coordinator, FMIWarningsCoordinator):
            sensor = FMIWarningLevelSensor(coordinator)
        elif isinstance(coordinator, FMIWarningMapCoordinator):
            sensor = FMIWarningMapSensor(coordinator)
        elif not isinstance(coordinator, FMIQueryCoordinator):
            continue
        elif "::forecast" in str(coordinator.measurement[CONF_QUERY_ID]):
            sensor = FMIForecastSensor(coordinator)
        else:
            sensor = FMISensor(coordinator)
        async_add_entities([sensor], config_subentry_id=coordinator.subentry.subentry_id)


@callback
def _add_normal_when_read(entry, coordinator: FMINormalCoordinator, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    """Add a normal's sensor once the normals are read. A station that has none gets no sensor."""
    added = False

    @callback
    def add() -> None:
        nonlocal added
        if not added and coordinator.data is not None and coordinator.data.days:
            added = True
            async_add_entities([FMINormalSensor(coordinator)], config_subentry_id=coordinator.subentry.subentry_id)

    # Stays for as long as the entry does, as a coordinator without listeners doesn't update itself.
    entry.async_on_unload(coordinator.async_add_listener(add))


class FMIQuerySensor(CoordinatorEntity[FMIQueryCoordinator], SensorEntity):
    """What observation and forecast sensors have in common."""

    _attr_attribution = ATTRIBUTION
    _attr_has_entity_name = True

    def __init__(self, coordinator: FMIQueryCoordinator):
        super().__init__(coordinator)
        self._attr_unique_id = coordinator.unique_id
        self._attr_device_info = coordinator.config_entry.runtime_data.devices[coordinator.subentry.subentry_id]
        # The measurement. The station is the device's name, which Home Assistant puts in front.
        self._attr_name = coordinator.measurement[CONF_LABEL]
        # Only for the icon in icons.json: the name above wins over a translated one.
        self._attr_translation_key = parameter_kind(coordinator.measurement[CONF_PARAMETER])
        self._config_attributes = get_config_attributes(coordinator)
        self._statistics_relabelled = False

    @property
    def _values(self) -> list[dict]:
        return self.coordinator.data["data"] if self.coordinator.data else []

    @property
    def _fmi_unit(self) -> str | None:
        """FMI's unit, or the user's, as it is spelled there."""
        return self.coordinator.data.get("unit") if self.coordinator.data else None

    @property
    def _class_and_unit(self) -> tuple[SensorDeviceClass | None, str | None]:
        return sensor_class(self.coordinator.measurement[CONF_PARAMETER], self._fmi_unit)

    @property
    def device_class(self) -> SensorDeviceClass | None:
        return self._class_and_unit[0]

    @property
    def state_class(self) -> SensorStateClass:
        return state_class(self.device_class)

    @property
    def native_unit_of_measurement(self) -> str | None:
        return self._class_and_unit[1]

    # The unit is known only once FMI has answered, which at startup it may not have.
    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        if self.coordinator.data:
            await self._async_relabel_statistics()

    @callback
    def _handle_coordinator_update(self) -> None:
        if not self._statistics_relabelled and self.coordinator.data:
            self.hass.async_create_task(self._async_relabel_statistics())
        super()._handle_coordinator_update()

    async def _async_relabel_statistics(self) -> None:
        if self._statistics_relabelled:
            return
        self._statistics_relabelled = True
        await async_relabel_statistics(self.hass, self.entity_id, self.device_class, self._fmi_unit, self.native_unit_of_measurement)

    def _location_attributes(self) -> dict:
        data = self.coordinator.data or {}
        return {ATTR_LATITUDE: data.get("latitude"), ATTR_LONGITUDE: data.get("longitude")}


class FMISensor(FMIQuerySensor):
    """The latest observed value."""

    @property
    def native_value(self):
        return self._values[0]["value"] if self._values else None

    @property
    def extra_state_attributes(self) -> dict:
        return {
            **self._location_attributes(),
            **self._config_attributes,
            ATTR_TIME: self._values[0]["time"] if self._values else None,
            ATTR_VALUE: self._values[0]["value"] if self._values else None,
        }


class FMIForecastSensor(FMIQuerySensor):
    """The next forecast value, with the whole forecast in the attributes."""

    # The whole forecast repeats on every refresh; history only needs the next value.
    _unrecorded_attributes = frozenset({ATTR_FORECAST})

    @property
    def native_value(self):
        now = dt_util.utcnow()
        return next((item["value"] for item in self._values if item["time"] > now), None)

    @property
    def extra_state_attributes(self) -> dict:
        return {
            **self._location_attributes(),
            **self._config_attributes,
            ATTR_FORECAST: [{ATTR_TIME: item["time"], ATTR_VALUE: item["value"]} for item in self._values],
        }


class FMINormalSensor(CoordinatorEntity[FMINormalCoordinator], SensorEntity):
    """What a measurement normally is today, with the normals around today in the attributes for a chart."""

    # History keeps the state of each day.
    _unrecorded_attributes = frozenset({ATTR_NORMAL})
    _attr_attribution = ATTRIBUTION
    _attr_has_entity_name = True
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: FMINormalCoordinator):
        super().__init__(coordinator)
        measurement = coordinator.measurement
        self._attr_unique_id = coordinator.unique_id
        self._attr_device_info = coordinator.config_entry.runtime_data.devices[coordinator.subentry.subentry_id]
        self._attr_name = f"{measurement[CONF_LABEL]}, {NORMAL.get(coordinator.language, NORMAL['eng'])}"
        self._attr_translation_key = parameter_kind(measurement[CONF_PARAMETER])
        self._attr_device_class, self._attr_native_unit_of_measurement = sensor_class(measurement[CONF_PARAMETER], coordinator.unit)

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(async_track_time_change(self.hass, self._async_new_day, hour=0, minute=0, second=0))

    @callback
    def _async_new_day(self, _now: datetime) -> None:
        self.async_write_ha_state()

    @property
    def native_value(self) -> float | None:
        return self.coordinator.data.on(dt_util.now().date())

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        normals = self.coordinator.data
        attributes: dict[str, Any] = {"source": normals.source, "years": f"{normals.first_year}–{normals.last_year}"}
        if normals.years_with_data is not None:
            attributes["years_with_data"] = normals.years_with_data
        return {**attributes, ATTR_NORMAL: normals.curve(dt_util.now().date())}


class FMIWarningLevelSensor(CoordinatorEntity[FMIWarningsCoordinator], SensorEntity):
    """The highest warning level in force now for the place: none, yellow, orange or red.

    Every warning that concerns the place, in force or coming up in the next
    few days, is listed in the attributes.
    """

    # The warning texts are long and repeat on every refresh; history only needs the level.
    _unrecorded_attributes = frozenset({ATTR_WARNINGS})
    _attr_attribution = ATTRIBUTION
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_icon = "mdi:alert"
    _attr_has_entity_name = True
    _attr_options = WARNING_LEVELS
    _attr_translation_key = "warning_level"

    def __init__(self, coordinator: FMIWarningsCoordinator):
        super().__init__(coordinator)
        self._attr_unique_id = coordinator.unique_id
        self._attr_device_info = coordinator.config_entry.runtime_data.devices[coordinator.subentry.subentry_id]
        self._config_attributes = get_warnings_config_attributes(coordinator)
        self._unsub_change: CALLBACK_TYPE | None = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(self._cancel_change)
        self._schedule_change()

    @callback
    def _handle_coordinator_update(self) -> None:
        self._schedule_change()
        super()._handle_coordinator_update()

    @callback
    def _schedule_change(self) -> None:
        """Write the state again when a warning comes into force or runs out, as the feed is read only every few minutes."""
        self._cancel_change()
        now = dt_util.utcnow()
        warnings = self.coordinator.data.warnings.values() if self.coordinator.data else ()
        moments = [moment for warning in warnings for moment in (warning.onset, warning.expires) if moment is not None and moment > now]
        if moments:
            self._unsub_change = async_track_point_in_utc_time(self.hass, self._async_change, min(moments))

    @callback
    def _async_change(self, _now) -> None:
        self._unsub_change = None
        self._schedule_change()
        self.async_write_ha_state()

    @callback
    def _cancel_change(self) -> None:
        if self._unsub_change is not None:
            self._unsub_change()
            self._unsub_change = None

    @property
    def native_value(self) -> str | None:
        if self.coordinator.data is None:
            return None
        return highest_level(self.coordinator.data.warnings, dt_util.utcnow())

    @property
    def extra_state_attributes(self) -> dict:
        now = dt_util.utcnow()
        # A warning that has run out since the last read of the feed, or while an outage keeps the last read, is over.
        current = (
            [warning for warning in self.coordinator.data.warnings.values() if warning.expires is None or now < warning.expires]
            if self.coordinator.data
            else []
        )
        warnings = sorted(current, key=lambda warning: warning.onset or now)
        return {
            **self._config_attributes,
            ATTR_ACTIVE_WARNINGS: sum(1 for warning in warnings if warning.is_active(now)),
            ATTR_WARNINGS: [warning.as_dict() for warning in warnings],
        }


class FMIWarningMapSensor(CoordinatorEntity[FMIWarningMapCoordinator], SensorEntity):
    """The areas with a warning, as a map feed. The state is their number."""

    # The outlines are tens of kilobytes: only the count goes to the database.
    _unrecorded_attributes = frozenset({MATCH_ALL})
    _attr_attribution = f"{ATTRIBUTION}, CC BY 4.0"
    _attr_icon = "mdi:map-marker-alert"
    _attr_has_entity_name = True
    _attr_translation_key = "warning_areas"

    def __init__(self, coordinator: FMIWarningMapCoordinator):
        super().__init__(coordinator)
        self._attr_unique_id = coordinator.unique_id
        self._attr_device_info = coordinator.config_entry.runtime_data.devices[coordinator.subentry.subentry_id]
        self._feed_attributes = feed_attributes(coordinator.language)

    @property
    def native_value(self) -> int:
        return len(self.coordinator.data.features)

    @property
    def extra_state_attributes(self) -> dict:
        return {
            "map_feed_version": 1,
            "feed_type": "weather",
            "updated": self.coordinator.data.updated.isoformat(),
            **self._feed_attributes,
            "geojson": {"type": "FeatureCollection", "features": self.coordinator.data.features},
        }


class FMILightningSensor(CoordinatorEntity[FMILightningCoordinator], SensorEntity):
    """What a place's lightning sensors have in common."""

    _attr_attribution = ATTRIBUTION
    _attr_has_entity_name = True
    # The unique id's suffix after the coordinator's, and the translation key.
    key: str

    def __init__(self, coordinator: FMILightningCoordinator):
        super().__init__(coordinator)
        self._attr_unique_id = f"{coordinator.unique_id}_{self.key}"
        self._attr_translation_key = f"lightning_{self.key}"
        self._attr_device_info = coordinator.config_entry.runtime_data.devices[coordinator.subentry.subentry_id]


class FMINearestLightningSensor(FMILightningSensor):
    """How far the nearest strike within the radius over the window is. Unknown when there is none."""

    key = "nearest"
    _attr_icon = "mdi:flash"
    _attr_device_class = SensorDeviceClass.DISTANCE
    _attr_native_unit_of_measurement = UnitOfLength.KILOMETERS
    _attr_suggested_display_precision = 1

    @property
    def native_value(self) -> float | None:
        nearest = self.coordinator.data.nearest
        return nearest.distance_km if nearest else None

    @property
    def extra_state_attributes(self) -> dict:
        nearest = self.coordinator.data.nearest
        if nearest is None:
            return {}
        return {
            ATTR_TIME: nearest.time.isoformat(),
            "bearing": nearest.bearing,
            "peak_current": nearest.peak_current,
            "cloud": nearest.cloud,
        }


class FMILightningCountSensor(FMILightningSensor):
    """How many strikes there were within the radius over the window."""

    key = "strikes"
    _attr_icon = "mdi:flash-outline"
    _attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self) -> int:
        return len(self.coordinator.data.strikes)

    @property
    def extra_state_attributes(self) -> dict:
        cloud = sum(strike.cloud for strike in self.coordinator.data.strikes)
        return {
            "ground_strikes": len(self.coordinator.data.strikes) - cloud,
            "cloud_strikes": cloud,
            "radius_km": self.coordinator.radius_km,
            "window_minutes": int(self.coordinator.window.total_seconds() // 60),
        }


class FMILatestLightningSensor(FMILightningSensor, RestoreSensor):
    """When the newest strike within the radius was, kept over restarts and past the window."""

    key = "latest"
    _attr_icon = "mdi:flash-alert"
    _attr_device_class = SensorDeviceClass.TIMESTAMP

    def __init__(self, coordinator: FMILightningCoordinator):
        super().__init__(coordinator)
        self._restored: datetime | None = None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        if (last := await self.async_get_last_sensor_data()) is not None and isinstance(last.native_value, datetime):
            self._restored = last.native_value

    @property
    def native_value(self) -> datetime | None:
        # Home Assistant saves the restore state even while the entity is unavailable, before any read has succeeded.
        latest = self.coordinator.data.latest if self.coordinator.data is not None else None
        if self._restored is not None and (latest is None or self._restored > latest):
            return self._restored
        return latest
