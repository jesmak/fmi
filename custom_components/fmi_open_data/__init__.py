"""FMI data and weather warnings for Home Assistant.

One config entry holds the language and the stale data settings. Every station, with the measurements read there,
every place, with its weather forecast, warnings and lightning, and every warning map is a config subentry and a device.
Each measurement, each place's forecast, warnings and lightning, and each warning map has its own coordinator.
"""

import asyncio
import logging
from dataclasses import dataclass

import homeassistant.helpers.config_validation as cv
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.typing import ConfigType

from .card import async_add_card_resources, async_remove_card_resources, async_serve_cards
from .const import (
    CONF_LIGHTNING,
    CONF_MEASUREMENTS,
    CONF_STRUCTURE,
    CONF_WARNING_TYPES,
    CONF_WEATHER,
    DOMAIN,
    STRUCTURE_VERSION,
    SUBENTRY_PLACE,
    SUBENTRY_STATION,
    SUBENTRY_WARNING_MAP,
)
from .lightning import FMILightningCoordinator
from .migration import CONF_MOVE_FROM, async_check_old_folder, async_move_old_entries
from .normals import FMINormalCoordinator, async_remove_normals, normal_coordinators
from .query_coordinator import FMIQueryCoordinator
from .sea_ice import async_register_commands
from .services import async_setup_services
from .structure import async_restructure, device_info
from .warning_coordinator import FMIWarningsCoordinator, WarningFeed
from .warning_map import FMIWarningMapCoordinator
from .weather_coordinator import FMIWeatherCoordinator

_LOGGER = logging.getLogger(__name__)

PLATFORMS = ["sensor", "binary_sensor", "event", "weather", "geo_location"]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

# The platforms each kind of coordinator has entities on.
ENTITY_DOMAINS = {
    FMIQueryCoordinator: ("sensor", "binary_sensor"),
    FMINormalCoordinator: ("sensor",),
    FMIWarningsCoordinator: ("sensor", "event"),
    FMIWarningMapCoordinator: ("sensor",),
    FMIWeatherCoordinator: ("weather",),
}
# A place's lightning sensors, by their unique id's suffix after the coordinator's. Its strikes are not registered.
LIGHTNING_SENSORS = ("nearest", "strikes", "latest")

type FMICoordinator = (
    FMIQueryCoordinator
    | FMINormalCoordinator
    | FMIWarningsCoordinator
    | FMIWarningMapCoordinator
    | FMIWeatherCoordinator
    | FMILightningCoordinator
)


@dataclass
class FMIRuntimeData:
    coordinators: list[FMICoordinator]
    warning_feed: WarningFeed
    # By subentry id.
    devices: dict[str, DeviceInfo]


type FMIConfigEntry = ConfigEntry[FMIRuntimeData]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    async_setup_services(hass)
    async_register_commands(hass)
    await async_serve_cards(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: FMIConfigEntry) -> bool:
    if CONF_MOVE_FROM in entry.data:
        await async_move_old_entries(hass, entry)
    await async_check_old_folder(hass)
    if entry.data.get(CONF_STRUCTURE) != STRUCTURE_VERSION:
        await async_restructure(hass, entry)
    # A change saved before the update listener is added below has nothing to reload the entry, so it is looked for then.
    # Taken after the migrations above, which save to the entry themselves and must not reload it.
    modified = entry.modified_at
    await async_add_card_resources(hass)

    feed = WarningFeed(hass)
    coordinators: list[FMICoordinator] = []

    for subentry in entry.subentries.values():
        if subentry.subentry_type == SUBENTRY_STATION:
            coordinators += [FMIQueryCoordinator(hass, entry, subentry, measurement) for measurement in subentry.data[CONF_MEASUREMENTS]]
        elif subentry.subentry_type == SUBENTRY_PLACE:
            if subentry.data.get(CONF_WARNING_TYPES):
                coordinators.append(FMIWarningsCoordinator(hass, entry, subentry, feed))
            if subentry.data.get(CONF_WEATHER):
                coordinators.append(FMIWeatherCoordinator(hass, entry, subentry))
            if subentry.data.get(CONF_LIGHTNING):
                coordinators.append(FMILightningCoordinator(hass, entry, subentry))
        elif subentry.subentry_type == SUBENTRY_WARNING_MAP:
            coordinators.append(FMIWarningMapCoordinator(hass, entry, subentry, feed))

    normals = normal_coordinators(hass, entry)
    entry.runtime_data = FMIRuntimeData(
        [*coordinators, *normals], feed, {subentry_id: device_info(subentry) for subentry_id, subentry in entry.subentries.items()}
    )
    _remove_dropped_entities(hass, entry, entry.runtime_data.coordinators)
    _remove_orphaned_issues(hass, coordinators)

    # A sensor that cannot be read becomes unavailable and keeps retrying; it
    # does not stop the others from being set up.
    await asyncio.gather(*(coordinator.async_refresh() for coordinator in coordinators))

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    # Not waited for, as the first read of a station can take thirty requests. A normal's sensor is added once it is read.
    for normal in normals:
        entry.async_create_background_task(hass, normal.async_refresh(), normal.name)

    # Adding, changing or removing a subentry, or changing the settings, reloads everything.
    entry.async_on_unload(entry.add_update_listener(async_update_listener))
    if entry.modified_at != modified:
        hass.config_entries.async_schedule_reload(entry.entry_id)

    return True


async def async_update_listener(hass: HomeAssistant, entry: FMIConfigEntry) -> None:
    hass.config_entries.async_schedule_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: FMIConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: FMIConfigEntry) -> None:
    await async_remove_card_resources(hass)
    await async_remove_normals(hass, entry)
    # Repair issues are not persistent, but they would stay until a restart.
    for domain, issue_id in list(ir.async_get(hass).issues):
        if domain == DOMAIN:
            ir.async_delete_issue(hass, DOMAIN, issue_id)


async def async_migrate_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    # Every entry of this domain is created at version 3, and a newer one means Home Assistant was downgraded.
    return entry.version <= 3


def _remove_dropped_entities(hass: HomeAssistant, entry: FMIConfigEntry, coordinators) -> None:
    """Remove the entities of measurements removed from a station, and of a place's forecast, warnings or lightning
    switched off.

    Only the entities of the entry's current subentries are looked at. Removing a subentry removes its own.
    """
    expected = set()
    for coordinator in coordinators:
        if isinstance(coordinator, FMILightningCoordinator):
            expected |= {("sensor", f"{coordinator.unique_id}_{key}") for key in LIGHTNING_SENSORS}
        else:
            expected |= {(domain, coordinator.unique_id) for domain in ENTITY_DOMAINS[type(coordinator)]}
    registry = er.async_get(hass)
    for registered in er.async_entries_for_config_entry(registry, entry.entry_id):
        if registered.config_subentry_id in entry.subentries and (registered.domain, registered.unique_id) not in expected:
            registry.async_remove(registered.entity_id)


def _remove_orphaned_issues(hass: HomeAssistant, coordinators) -> None:
    """Drop no-data repair issues of measurements that no longer exist."""
    current = {coordinator.issue_id for coordinator in coordinators if isinstance(coordinator, FMIQueryCoordinator)}
    for domain, issue_id in list(ir.async_get(hass).issues):
        if domain == DOMAIN and issue_id.startswith("no_data_") and issue_id not in current:
            ir.async_delete_issue(hass, DOMAIN, issue_id)
