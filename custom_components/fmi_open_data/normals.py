"""What a measurement normally is at each time of the year: the air temperature, the snow depth and the sea level.

FMI publishes monthly normals of 1991–2020 for about half of its weather stations and for most of its mareographs. They
are drawn out to the days of the year. A weather station without them gets the average of its own daily observations
over the thirty full years before this one, when there are enough of them.

The normals are read once a year and kept in Home Assistant's storage, by station and kind, so that measurements of the
same thing at one station share them.
"""

import asyncio
import logging
from collections.abc import Mapping
from dataclasses import asdict, dataclass, field
from datetime import date, datetime, time, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .const import (
    CONF_LABEL,
    CONF_LANG,
    CONF_MEASUREMENTS,
    CONF_PARAMETER,
    CONF_QUERY_ID,
    CONF_TARGET,
    CONF_TARGET_TYPE,
    CONF_UNIT,
    DOMAIN,
    SUBENTRY_STATION,
)
from .query_coordinator import measurement_key
from .session import FMIException, FMINoData, FMISession

_LOGGER = logging.getLogger(__name__)

STORAGE_VERSION = 1
# Raised when the way the normals are worked out changes, so that the ones kept from before are read again.
RULES = 1

TEMPERATURE = "temperature"
SNOW = "snow"
WATER_LEVEL = "water_level"
WATER_LEVEL_N2000 = "water_level_n2000"

# The measurements with a normal, by their parameter: the kind, and the unit FMI gives the parameter in, if it says.
PARAMETERS: dict[str, tuple[str, str | None]] = {
    "t2m": (TEMPERATURE, "°C"),
    "ta_pt1h_avg": (TEMPERATURE, "°C"),
    "tday": (TEMPERATURE, "°C"),
    "snow_aws": (SNOW, "cm"),
    "snow": (SNOW, "cm"),
    "watlev": (WATER_LEVEL, "mm"),
    "wlevn2k_pt1s_instant": (WATER_LEVEL_N2000, None),
}

WEATHER_NORMALS_QUERY_ID = "fmi::observations::weather::monthly::30year::multipointcoverage"
SEA_NORMALS_QUERY_ID = "fmi::observations::mareograph::monthly::30year::multipointcoverage"
SEA_QUERY_ID = "fmi::observations::mareograph::multipointcoverage"
DAILY_QUERY_ID = "fmi::observations::weather::daily::multipointcoverage"
DAILY_PARAMETERS = {TEMPERATURE: "tday", SNOW: "snow"}

# FMI gives the normals of a period on the days of the period's first year.
NORMAL_YEARS = (1991, 2020)
# The years an average of our own is from, and how many of them a calendar day needs.
YEARS = 30
MIN_YEARS = 10
# A calendar day's average is taken from this many days to each side of it.
SMOOTHING = 5

# The calendar days are those of a leap year, so the 29th of February has a normal of its own.
_LEAP_YEAR = 2000
_DAYS = 366

# The normals on a sensor: how far back and ahead of today, with a value this many days apart.
CURVE_BACK = 370
CURVE_AHEAD = 15
CURVE_STEP = 5


@dataclass(frozen=True)
class Normals:
    # The normal on each calendar day, as "MM-DD". Empty when there is none for the station.
    days: dict[str, float] = field(default_factory=dict)
    # "fmi" for FMI's own normals and "computed" for an average of the station's daily observations.
    source: str | None = None
    first_year: int | None = None
    last_year: int | None = None
    # How many of the years an average of our own has observations from.
    years_with_data: int | None = None

    def on(self, day: date) -> float | None:
        return self.days.get(day.strftime("%m-%d"))

    def curve(self, today: date) -> list[dict[str, Any]]:
        """The normals around today, each at noon of its day."""
        zone = dt_util.get_default_time_zone()
        days = [today + timedelta(days=offset) for offset in range(-CURVE_BACK, CURVE_AHEAD + 1, CURVE_STEP)]
        return [
            {"time": datetime.combine(day, time(12), tzinfo=zone), "value": value} for day in days if (value := self.on(day)) is not None
        ]


def normal_kind(measurement: Mapping[str, Any], target_type: str) -> str | None:
    """The kind of normal a measurement has, or None. Only a station has one, not a place name or a forecast point."""
    query_id = str(measurement[CONF_QUERY_ID])
    if target_type != "fmisid" or "::observations::" not in query_id or "::30year" in query_id:
        return None
    return PARAMETERS.get(str(measurement[CONF_PARAMETER]).lower(), (None, None))[0]


def _ordinal(month: int, day: int) -> int:
    return date(_LEAP_YEAR, month, day).timetuple().tm_yday - 1


def _by_calendar_day(values: list[float | None], decimals: int) -> dict[str, float]:
    start = date(_LEAP_YEAR, 1, 1)
    return {
        (start + timedelta(days=ordinal)).strftime("%m-%d"): round(value, decimals)
        for ordinal, value in enumerate(values)
        if value is not None
    }


def days_from_points(points: list[tuple[float, float]]) -> list[float]:
    """A value for each day of the year, on straight lines between the points, the year's end joined to its start."""
    around = [(points[-1][0] - _DAYS, points[-1][1]), *points, (points[0][0] + _DAYS, points[0][1])]
    days = []
    index = 0
    for day in range(_DAYS):
        while around[index + 1][0] < day:
            index += 1
        (start, low), (end, high) = around[index], around[index + 1]
        days.append(low + (high - low) * (day - start) / (end - start))
    return days


def days_from_months(means: list[float]) -> list[float]:
    """A value for each day of the year whose mean over each month is the month's.

    Straight lines between the months' middles cut the year's peaks, so the points are moved until the means are right.
    """
    starts = [_ordinal(month, 1) for month in range(1, 13)] + [_DAYS]
    months = list(zip(starts[:-1], starts[1:], strict=True))
    values = list(means)
    days: list[float] = []
    for _ in range(20):
        days = days_from_points([((start + end - 1) / 2, value) for (start, end), value in zip(months, values, strict=True)])
        values = [
            value + mean - sum(days[start:end]) / (end - start) for value, mean, (start, end) in zip(values, means, months, strict=True)
        ]
    return days


def days_from_observations(rows: list[tuple[date, float]]) -> list[float | None]:
    """The average of each calendar day over the years, or None for a day too few of the years have.

    A year's value for a day is the average of the days around it, and each year weighs the same.
    """
    by_day: list[dict[int, float]] = [{} for _ in range(_DAYS)]
    for day, value in rows:
        by_day[_ordinal(day.month, day.day)][day.year] = value
    days: list[float | None] = []
    for ordinal in range(_DAYS):
        years: dict[int, list[float]] = {}
        for offset in range(-SMOOTHING, SMOOTHING + 1):
            for year, value in by_day[(ordinal + offset) % _DAYS].items():
                years.setdefault(year, []).append(value)
        enough = len(years) >= MIN_YEARS
        days.append(sum(sum(values) / len(values) for values in years.values()) / len(years) if enough else None)
    return days


def _rows(query_id: str, station: str, start: str, end: str | None, parameters: str) -> list[dict[str, Any]]:
    params = {"storedquery_id": query_id, "fmisid": station, "starttime": start, "endtime": end, "parameters": parameters}
    try:
        return FMISession().get_coverage("eng", params)
    except FMINoData:
        return []


def _monthly(query_id: str, station: str, parameters: str) -> dict[int, dict[str, Any]]:
    """FMI's normals by month."""
    year = NORMAL_YEARS[0]
    return {row["time"].month: row for row in _rows(query_id, station, f"{year}-01-01T00:00:00Z", f"{year}-12-31T00:00:00Z", parameters)}


def _by_month(query_id: str, station: str, parameter: str) -> list[float] | None:
    """FMI's normal of each month, or None unless every month has one."""
    months = _monthly(query_id, station, parameter)
    values = [months.get(month, {}).get(parameter) for month in range(1, 13)]
    return None if None in values else values


def _snow(station: str) -> list[float] | None:
    """FMI's normal snow depth, given for the middle and the last day of each month. No snow is -1."""
    months = _monthly(WEATHER_NORMALS_QUERY_ID, station, "SND15P1M,SND31P1M")
    points = []
    for month in range(1, 13):
        last = (date(_LEAP_YEAR, month, 28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
        for ordinal, parameter in ((_ordinal(month, 15), "SND15P1M"), (_ordinal(month, last.day), "SND31P1M")):
            value = months.get(month, {}).get(parameter)
            if value is None:
                return None
            points.append((float(ordinal), max(value, 0.0)))
    return days_from_points(points)


def _height_of_mean_water(station: str, now: datetime) -> float:
    """The theoretical mean water level in the N2000 system now. Raises FMIException when FMI doesn't tell it."""
    start = (now - timedelta(days=2)).strftime("%Y-%m-%dT%H:%M:%SZ")
    rows = _rows(SEA_QUERY_ID, station, start, None, "WATLEV,WLEVN2K_PT1S_INSTANT")
    for row in reversed(rows):
        if row.get("WATLEV") is not None and row.get("WLEVN2K_PT1S_INSTANT") is not None:
            return row["WLEVN2K_PT1S_INSTANT"] - row["WATLEV"]
    raise FMIException("FMI gave no water level in both height systems")


def _computed(kind: str, station: str, last: int) -> Normals:
    """The average of the station's own daily observations over the thirty years until the last one."""
    parameter = DAILY_PARAMETERS[kind]
    first = last - YEARS + 1
    observed: list[tuple[date, float]] = []
    # A request takes 372 days at most.
    for year in range(first, last + 1):
        for row in _rows(DAILY_QUERY_ID, station, f"{year}-01-01T00:00:00Z", f"{year}-12-31T00:00:00Z", parameter):
            if row[parameter] is not None:
                value = max(row[parameter], 0.0) if kind == SNOW else row[parameter]
                observed.append((row["time"].date(), value))
    days = _by_calendar_day(days_from_observations(observed), 1)
    return Normals(days, "computed", first, last, len({day.year for day, _ in observed})) if days else Normals()


def read_normals(kind: str, station: str, now: datetime) -> Normals:
    """Read a station's normals from FMI. They are empty when it has none. Raises FMIException."""
    if kind in (WATER_LEVEL, WATER_LEVEL_N2000):
        # The land rises and the sea with it at different paces, so a normal in N2000 is off by up to ten centimetres
        # by now. The one from the theoretical mean water level isn't, as that mean moves along.
        means = _by_month(SEA_NORMALS_QUERY_ID, station, "WLEVP1MAVG_P30Y_AVG")
        if means is None:
            return Normals()
        height = _height_of_mean_water(station, now) if kind == WATER_LEVEL_N2000 else 0.0
        return Normals(_by_calendar_day([value + height for value in days_from_months(means)], 0), "fmi", *NORMAL_YEARS)
    if kind == SNOW:
        days = _snow(station)
    else:
        means = _by_month(WEATHER_NORMALS_QUERY_ID, station, "TAP1M")
        days = days_from_months(means) if means is not None else None
    if days is not None:
        return Normals(_by_calendar_day(days, 1), "fmi", *NORMAL_YEARS)
    return _computed(kind, station, dt_util.as_local(now).year - 1)


def _store(hass: HomeAssistant, entry: ConfigEntry) -> Store[dict[str, Any]]:
    return Store(hass, STORAGE_VERSION, f"{DOMAIN}.normals.{entry.entry_id}")


async def async_remove_normals(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await _store(hass, entry).async_remove()


class NormalsReader:
    """An entry's normals by station and kind, kept over restarts and read from FMI when the year changes."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, wanted: set[str]):
        self._hass = hass
        self._store = _store(hass, entry)
        # The normals of a measurement that was removed are dropped at the next save.
        self._wanted = wanted
        self._kept: dict[str, dict[str, Any]] | None = None
        # One station at a time, as thirty years of daily observations are thirty requests.
        self._lock = asyncio.Lock()

    @staticmethod
    def key(station: str, kind: str) -> str:
        return f"{station}_{kind}"

    async def async_get(self, station: str, kind: str) -> Normals:
        """The station's normals. Raises FMIException when they have never been read and can't be now."""
        async with self._lock:
            if self._kept is None:
                stored = await self._store.async_load() or {}
                self._kept = stored["normals"] if stored.get("rules") == RULES else {}
            key = self.key(station, kind)
            kept = self._kept.get(key)
            now = dt_util.utcnow()
            year = dt_util.as_local(now).year
            if kept is None or kept["read"] != year:
                try:
                    normals = await self._hass.async_add_executor_job(read_normals, kind, station, now)
                except FMIException as exception:
                    if kept is None:
                        raise
                    # Last year's are as good until FMI answers.
                    _LOGGER.debug(f"Could not read the normals of {key} again: {exception}")
                else:
                    # An empty answer doesn't replace the normals there already are.
                    kept = {"read": year, **asdict(normals)} if normals.days or kept is None else {**kept, "read": year}
                    self._kept[key] = kept
                    current = {key: value for key, value in self._kept.items() if key in self._wanted}
                    await self._store.async_save({"rules": RULES, "normals": current})
            return Normals(**{name: value for name, value in kept.items() if name != "read"})


class FMINormalCoordinator(DataUpdateCoordinator[Normals]):
    """The normals of one measurement. The hourly update reads them from FMI only once a year, or until it has."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: ConfigEntry,
        subentry: ConfigSubentry,
        measurement: Mapping[str, Any],
        kind: str,
        reader: NormalsReader,
    ):
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=f"{DOMAIN} {subentry.title} {measurement[CONF_LABEL]} normal",
            update_interval=timedelta(hours=1),
            always_update=False,
        )
        self.subentry = subentry
        self.measurement = measurement
        self.language: str = entry.data[CONF_LANG]
        self.unique_id = f"{subentry.subentry_id}_{measurement_key(measurement)}_normal"
        # The measurement's own unit, so that the two are drawn on the same scale.
        self.unit: str | None = measurement.get(CONF_UNIT) or PARAMETERS[str(measurement[CONF_PARAMETER]).lower()][1]
        self._kind = kind
        self._reader = reader

    async def _async_update_data(self) -> Normals:
        try:
            return await self._reader.async_get(str(self.subentry.data[CONF_TARGET]), self._kind)
        except FMIException as exception:
            raise UpdateFailed(f"Could not read the normals of {self.measurement[CONF_LABEL]} from FMI: {exception}") from exception


def normal_coordinators(hass: HomeAssistant, entry: ConfigEntry) -> list[FMINormalCoordinator]:
    """A coordinator for each measurement of the entry's stations that can have a normal."""
    found = [
        (subentry, measurement, kind)
        for subentry in entry.subentries.values()
        if subentry.subentry_type == SUBENTRY_STATION
        for measurement in subentry.data[CONF_MEASUREMENTS]
        if (kind := normal_kind(measurement, subentry.data[CONF_TARGET_TYPE])) is not None
    ]
    reader = NormalsReader(hass, entry, {NormalsReader.key(str(subentry.data[CONF_TARGET]), kind) for subentry, _, kind in found})
    return [FMINormalCoordinator(hass, entry, subentry, measurement, kind, reader) for subentry, measurement, kind in found]
