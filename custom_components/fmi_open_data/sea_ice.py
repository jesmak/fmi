"""The websocket command the sea ice card asks a station's winters with.

The ice sensor has only what has been measured since it was added, so the winters are read from FMI. A winter that is
over doesn't change, so it is read once and kept until Home Assistant restarts.
"""

import asyncio
from datetime import UTC, datetime
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util
from homeassistant.util.hass_dict import HassKey

from .const import API_TIME_FORMAT, CONF_LANG, CONF_QUERY_ID, CONF_TARGET, CONF_TARGET_TYPE, DOMAIN
from .query_coordinator import FMIQueryCoordinator
from .session import FMIException, FMISession

QUERY_ID = "fmi::observations::seaice::manual::timevaluepair"
ICE = "ICE_PT1S_INSTANT"
SNOW = "SNDICE_PT1M_AVG"

# August, from which on a winter is the one to come. A winter is named by the year it starts in.
WINTER_STARTS = 8
MOST_EARLIER_WINTERS = 5

type Winter = list[dict[str, Any]]

# The winters that are over, by the station's target and the winter.
KEPT: HassKey[dict[tuple[str, str, int], Winter]] = HassKey(f"{DOMAIN}_sea_ice")


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    hass.data[KEPT] = {}
    websocket_api.async_register_command(hass, websocket_sea_ice)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/sea_ice",
        vol.Required("entity_id"): cv.entity_id,
        vol.Optional("earlier_winters", default=0): vol.All(int, vol.Range(min=0, max=MOST_EARLIER_WINTERS)),
    }
)
@websocket_api.async_response
async def websocket_sea_ice(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """This winter's measurements at the sensor's station and those of the earlier winters asked for, the newest first."""
    entity = er.async_get(hass).async_get(msg["entity_id"])
    entry = hass.config_entries.async_get_entry(entity.config_entry_id) if entity and entity.config_entry_id else None
    if entity is None or entry is None or entity.platform != DOMAIN:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, f"{msg['entity_id']} is not a sensor of {DOMAIN}")
        return
    if entry.state is not ConfigEntryState.LOADED:
        # Not refused for good: the integration is loaded again after a reload, so the card tries again.
        connection.send_error(msg["id"], "not_loaded", f"The station of {msg['entity_id']} is not loaded")
        return
    measurement = next(
        (
            coordinator.measurement
            for coordinator in entry.runtime_data.coordinators
            if isinstance(coordinator, FMIQueryCoordinator) and coordinator.unique_id == entity.unique_id
        ),
        None,
    )
    if measurement is None or measurement[CONF_QUERY_ID] != QUERY_ID:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_SUPPORTED, f"{msg['entity_id']} is not a sea ice sensor")
        return

    now = dt_util.utcnow()
    current = now.year if now.month >= WINTER_STARTS else now.year - 1
    winters = [current - back for back in range(msg["earlier_winters"] + 1)]
    try:
        read = await asyncio.gather(*(_async_winter(hass, measurement, winter, now) for winter in winters))
    except FMIException as exception:
        connection.send_error(msg["id"], "connection_problem", str(exception))
        return
    connection.send_result(
        msg["id"], {"winters": [{"winter": winter, "measurements": rows} for winter, rows in zip(winters, read, strict=True)]}
    )


async def _async_winter(hass: HomeAssistant, measurement: dict[str, Any], winter: int, now: datetime) -> Winter:
    kept = hass.data[KEPT]
    key = (measurement[CONF_TARGET_TYPE], str(measurement[CONF_TARGET]), winter)
    if key in kept:
        return kept[key]
    start, end = datetime(winter, WINTER_STARTS, 1, tzinfo=UTC), datetime(winter + 1, WINTER_STARTS, 1, tzinfo=UTC)
    params = {
        "storedquery_id": QUERY_ID,
        measurement[CONF_TARGET_TYPE]: measurement[CONF_TARGET],
        "parameters": f"{ICE},{SNOW}",
        "starttime": start.strftime(API_TIME_FORMAT),
        "endtime": min(end, now).strftime(API_TIME_FORMAT),
    }
    # One request for each winter, as FMI refuses a range of more than about two years.
    _, rows = await hass.async_add_executor_job(FMISession().get_observations, measurement[CONF_LANG], params)
    # The snow alone says nothing of the ice.
    measured = [{"time": row["time"].isoformat(), "ice": row[ICE], "snow": row.get(SNOW)} for row in rows if row.get(ICE) is not None]
    if end <= now:
        kept[key] = measured
    return measured
