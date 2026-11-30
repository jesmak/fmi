"""Lightning near a place: the strikes FMI's lightning location network has seen within a radius over a time window."""

import logging
import math
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util
from homeassistant.util.location import distance

from .const import (
    API_LIGHTNING_QUERY_ID,
    API_TIME_FORMAT,
    CONF_LANG,
    CONF_LIGHTNING,
    CONF_LIGHTNING_RADIUS,
    CONF_LIGHTNING_WINDOW,
    CONF_LOCATION,
    DOMAIN,
    LIGHTNING_OUTAGE_GRACE,
    LIGHTNING_SCAN_INTERVAL,
)
from .session import FMIException, FMISession

_LOGGER = logging.getLogger(__name__)

KM_PER_DEGREE = 111.32


@dataclass(frozen=True)
class Strike:
    time: datetime
    latitude: float
    longitude: float
    distance_km: float
    # Degrees clockwise from north, from the place to the strike.
    bearing: float
    # kA, negative for a negative flash.
    peak_current: float | None
    cloud: bool
    # How many strokes the flash had.
    multiplicity: int | None
    # The longer axis of the location's error ellipse, km.
    error_km: float | None


@dataclass(frozen=True)
class LightningData:
    # The strikes within the radius over the window, newest first.
    strikes: list[Strike]
    # The newest strike seen within the radius since Home Assistant started, which may be older than the window.
    latest: datetime | None

    @property
    def nearest(self) -> Strike | None:
        return min(self.strikes, key=lambda strike: strike.distance_km, default=None)


def bounding_box(latitude: float, longitude: float, radius_km: float) -> str:
    """The box around the circle, as FMI's bbox: west, south, east, north."""
    north_south = radius_km / KM_PER_DEGREE
    east_west = radius_km / (KM_PER_DEGREE * max(math.cos(math.radians(latitude)), 0.01))
    return f"{longitude - east_west:.4f},{latitude - north_south:.4f},{longitude + east_west:.4f},{latitude + north_south:.4f}"


def bearing(latitude: float, longitude: float, to_latitude: float, to_longitude: float) -> float:
    """The initial bearing from one point to another, degrees clockwise from north."""
    lat1, lat2 = math.radians(latitude), math.radians(to_latitude)
    delta = math.radians(to_longitude - longitude)
    x = math.sin(delta) * math.cos(lat2)
    y = math.cos(lat1) * math.sin(lat2) - math.sin(lat1) * math.cos(lat2) * math.cos(delta)
    return (math.degrees(math.atan2(x, y)) + 360) % 360


def strikes_near(rows: list[dict[str, Any]], latitude: float, longitude: float, radius_km: float) -> list[Strike]:
    """The strikes of FMI's rows within the radius, newest first. The box FMI was asked for has its corners outside."""
    strikes = []
    for row in rows:
        metres = distance(latitude, longitude, row["latitude"], row["longitude"])
        if metres is None or metres > radius_km * 1000:
            continue
        multiplicity = row.get("multiplicity")
        strikes.append(
            Strike(
                time=row["time"],
                latitude=row["latitude"],
                longitude=row["longitude"],
                distance_km=round(metres / 1000, 1),
                bearing=round(bearing(latitude, longitude, row["latitude"], row["longitude"])),
                peak_current=row.get("peak_current"),
                cloud=row.get("cloud_indicator") == 1,
                multiplicity=int(multiplicity) if multiplicity is not None else None,
                error_km=row.get("ellipse_major"),
            )
        )
    return sorted(strikes, key=lambda strike: strike.time, reverse=True)


class FMILightningCoordinator(DataUpdateCoordinator[LightningData]):
    """The lightning near one place."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, subentry: ConfigSubentry):
        super().__init__(
            hass, _LOGGER, config_entry=entry, name=f"{DOMAIN} {subentry.title} lightning", update_interval=LIGHTNING_SCAN_INTERVAL
        )
        self.subentry = subentry
        self.unique_id = f"{subentry.subentry_id}_lightning"
        settings = subentry.data[CONF_LIGHTNING]
        self.radius_km = float(settings[CONF_LIGHTNING_RADIUS])
        self.window = timedelta(minutes=settings[CONF_LIGHTNING_WINDOW])
        location = subentry.data[CONF_LOCATION]
        self.latitude = float(location["latitude"])
        self.longitude = float(location["longitude"])
        self._read_at: datetime | None = None

    async def _async_update_data(self) -> LightningData:
        now = dt_util.utcnow().replace(microsecond=0)
        params = {
            "storedquery_id": API_LIGHTNING_QUERY_ID,
            "bbox": bounding_box(self.latitude, self.longitude, self.radius_km),
            "starttime": (now - self.window).strftime(API_TIME_FORMAT),
            "endtime": now.strftime(API_TIME_FORMAT),
        }
        try:
            # A storm over the box brings thousands of strikes an hour, so the filtering is done off the event loop too.
            strikes = await self.hass.async_add_executor_job(self._read, self.config_entry.data[CONF_LANG], params)
        except FMIException as exception:
            if self.data is not None and self._read_at is not None and now - self._read_at < LIGHTNING_OUTAGE_GRACE:
                _LOGGER.debug(f"Could not read FMI's lightning, keeping the last strikes: {exception}")
                return self.data
            raise UpdateFailed(f"Could not read FMI's lightning: {exception}") from exception
        self._read_at = now

        latest = strikes[0].time if strikes else None
        if self.data is not None and self.data.latest is not None and (latest is None or self.data.latest > latest):
            latest = self.data.latest
        return LightningData(strikes, latest)

    def _read(self, lang: str, params: dict[str, Any]) -> list[Strike]:
        return strikes_near(FMISession().get_positioned_coverage(lang, params), self.latitude, self.longitude, self.radius_km)
