"""A place's lightning strikes as geo_location entities, for map cards, when the place asks for them.

The entities come and go with the strikes, so they have no unique id and stay out of the entity registry, as
Blitzortung's do. Each read replaces the set with the newest strikes within the radius over the window.
"""

import hashlib

from homeassistant.components.geo_location import GeolocationEvent
from homeassistant.const import MATCH_ALL, UnitOfLength
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util.unit_conversion import DistanceConverter
from homeassistant.util.unit_system import US_CUSTOMARY_SYSTEM

from .const import ATTRIBUTION, CONF_LIGHTNING, CONF_LIGHTNING_STRIKES, DOMAIN, MAX_STRIKE_ENTITIES
from .lightning import FMILightningCoordinator, Strike


async def async_setup_entry(hass: HomeAssistant, entry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    for coordinator in entry.runtime_data.coordinators:
        if isinstance(coordinator, FMILightningCoordinator) and coordinator.subentry.data[CONF_LIGHTNING].get(CONF_LIGHTNING_STRIKES):
            strikes = StrikeEntities(hass, coordinator, async_add_entities)
            strikes.update()
            entry.async_on_unload(coordinator.async_add_listener(strikes.update))


class StrikeEntities:
    """The strike entities of one place."""

    def __init__(self, hass: HomeAssistant, coordinator: FMILightningCoordinator, async_add_entities: AddConfigEntryEntitiesCallback):
        self._hass = hass
        self._coordinator = coordinator
        self._async_add_entities = async_add_entities
        self._entities: dict[str, FMIStrikeEvent] = {}

    @callback
    def update(self) -> None:
        # A failed read keeps the coordinator's old strikes, which are no longer current.
        strikes = self._coordinator.data.strikes if self._coordinator.data is not None and self._coordinator.last_update_success else []
        wanted = {strike_id(self._coordinator.subentry.subentry_id, strike): strike for strike in strikes[:MAX_STRIKE_ENTITIES]}
        for key in [key for key in self._entities if key not in wanted]:
            self._hass.async_create_task(self._entities.pop(key).async_remove(force_remove=True))
        new = [FMIStrikeEvent(key, strike, self._hass) for key, strike in wanted.items() if key not in self._entities]
        self._entities.update((entity.strike_key, entity) for entity in new)
        if new:
            self._async_add_entities(new)


def strike_id(subentry_id: str, strike: Strike) -> str:
    """A strike's id at a place. Two places can both have the same strike."""
    text = f"{subentry_id} {strike.time.timestamp()} {strike.latitude} {strike.longitude}"
    return hashlib.sha1(text.encode()).hexdigest()[:12]


class FMIStrikeEvent(GeolocationEvent):
    """One lightning strike near a place."""

    _attr_attribution = ATTRIBUTION
    _attr_has_entity_name = True
    _attr_icon = "mdi:flash"
    _attr_should_poll = False
    _attr_source = DOMAIN
    _attr_translation_key = "lightning_strike"
    _unrecorded_attributes = frozenset({MATCH_ALL})

    def __init__(self, key: str, strike: Strike, hass: HomeAssistant):
        self.strike_key = key
        self.entity_id = f"geo_location.{DOMAIN}_lightning_{key}"
        self._attr_latitude = strike.latitude
        self._attr_longitude = strike.longitude
        if hass.config.units is US_CUSTOMARY_SYSTEM:
            self._attr_unit_of_measurement = UnitOfLength.MILES
            self._attr_distance = round(DistanceConverter.convert(strike.distance_km, UnitOfLength.KILOMETERS, UnitOfLength.MILES), 1)
        else:
            self._attr_unit_of_measurement = UnitOfLength.KILOMETERS
            self._attr_distance = strike.distance_km
        self._attr_extra_state_attributes = {
            # map-timeline-card places a strike in time by this, as it does Blitzortung's.
            "publication_date": strike.time,
            "peak_current": strike.peak_current,
            "cloud": strike.cloud,
            "multiplicity": strike.multiplicity,
            "error_km": strike.error_km,
        }
