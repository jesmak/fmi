"""What a measurement normally is: FMI's monthly normals drawn out to days, averages of our own, and their sensor."""

from datetime import UTC, date, datetime, timedelta

import pytest
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from pytest_homeassistant.common import MockConfigEntry, async_fire_time_changed
from test_no_data import FakeApi, _setup

from custom_components.fmi_open_data import normals
from custom_components.fmi_open_data.const import CONF_LANG, CONF_PARAMETER, CONF_QUERY_ID, DOMAIN
from custom_components.fmi_open_data.normals import (
    SNOW,
    TEMPERATURE,
    WATER_LEVEL_N2000,
    Normals,
    NormalsReader,
    async_remove_normals,
    days_from_observations,
    normal_kind,
)
from custom_components.fmi_open_data.session import FMIException

# The real function, before the tests' own stands in for it.
read_normals = normals.read_normals

NORMAL_SENSOR = "sensor.helsinki_kaisaniemi_air_temperature_normal"
NOW = datetime(2026, 3, 10, 10, 0, tzinfo=UTC)
MONTHS = [-5.0, -6.0, -2.0, 4.0, 10.0, 15.0, 18.0, 16.0, 11.0, 5.0, 1.0, -3.0]


def every_day(value: float) -> dict[str, float]:
    return {(date(2000, 1, 1) + timedelta(days=day)).strftime("%m-%d"): value for day in range(366)}


class FakeCoverage:
    """Stands in for FMISession.get_coverage, with rows by query."""

    def __init__(self, monkeypatch, **answers):
        self.answers = answers
        self.asked: list[dict] = []
        monkeypatch.setattr(normals, "FMISession", lambda: self)

    def get_coverage(self, lang, params):
        self.asked.append(params)
        query = params["storedquery_id"]
        kind = "normals" if "30year" in query else "daily" if "daily" in query else "latest"
        rows = self.answers.get(kind, [])
        return rows(int(params["starttime"][:4])) if callable(rows) else rows


def monthly(**values: list) -> list[dict]:
    return [
        {"time": datetime(1991, month, 1, tzinfo=UTC), **{name: of_month[month - 1] for name, of_month in values.items()}}
        for month in range(1, 13)
    ]


def test_the_days_keep_each_months_mean():
    days = normals.days_from_months(MONTHS)

    assert len(days) == 366
    assert sum(days[:31]) / 31 == pytest.approx(MONTHS[0], abs=0.01)
    assert sum(days[182:213]) / 31 == pytest.approx(MONTHS[6], abs=0.01)
    # The peak is higher than its month's mean, and the year's end meets its start.
    assert max(days) > MONTHS[6]
    assert abs(days[-1] - days[0]) < 0.5


def test_snow_is_read_from_the_middle_and_the_end_of_the_months(monkeypatch):
    middle = [10.0, 20.0, 30.0, -1.0, -1.0, -1.0, -1.0, -1.0, -1.0, -1.0, -1.0, 4.0]
    end = [15.0, 25.0, 10.0, -1.0, -1.0, -1.0, -1.0, -1.0, -1.0, -1.0, 2.0, 8.0]
    FakeCoverage(monkeypatch, normals=monthly(SND15P1M=middle, SND31P1M=end))

    found = read_normals(SNOW, "101030", NOW)

    assert (found.source, found.first_year, found.last_year) == ("fmi", 1991, 2020)
    assert [found.days[day] for day in ("01-15", "01-23", "01-31", "07-01", "11-30")] == [10.0, 12.5, 15.0, 0.0, 2.0]


def test_the_sea_level_in_n2000_follows_the_mean_water_of_today(monkeypatch):
    latest = [
        {"time": NOW, "WATLEV": 113.0, "WLEVN2K_PT1S_INSTANT": 331.0},
        {"time": NOW, "WATLEV": None, "WLEVN2K_PT1S_INSTANT": 340.0},
    ]
    FakeCoverage(monkeypatch, normals=monthly(WLEVP1MAVG_P30Y_AVG=[100.0] * 12), latest=latest)

    assert set(read_normals(WATER_LEVEL_N2000, "134254", NOW).days.values()) == {318.0}


def observations(first: int, value=lambda day: 1.0):
    def year_of(year: int) -> list[dict]:
        start = datetime(year, 1, 1, tzinfo=UTC)
        days = [start + timedelta(days=day) for day in range(365)]
        return [{"time": day, "snow": value(day), "tday": value(day)} for day in days] if year >= first else []

    return year_of


def test_a_station_without_a_normal_gets_the_average_of_its_own_years(monkeypatch):
    # A normal with a month missing is no normal.
    api = FakeCoverage(monkeypatch, normals=monthly(TAP1M=[None, *MONTHS[1:]]), daily=observations(2014, lambda day: day.year - 2000))

    found = read_normals(TEMPERATURE, "101004", NOW)

    assert (found.source, found.first_year, found.last_year, found.years_with_data) == ("computed", 1996, 2025, 12)
    assert found.days["07-01"] == 19.5
    assert len(api.asked) == 31


def test_too_few_years_give_no_normal(monkeypatch):
    FakeCoverage(monkeypatch, daily=observations(2017))

    assert read_normals(SNOW, "101004", NOW) == Normals()


def test_a_day_is_averaged_with_the_five_on_each_side_over_the_new_year_too():
    days = [date(2010, 1, 1) + timedelta(days=day) for day in range(3652)]
    found = days_from_observations([(day, 11.0 if (day.month, day.day) == (1, 1) else 0.0) for day in days])

    # The 27th of December and the 6th of January are the last to have the 1st of January among theirs.
    assert [found[day] for day in (360, 361, 0, 5, 6)] == pytest.approx([0.0, 1.0, 1.0, 1.0, 0.0])


def test_each_year_weighs_the_same_and_ten_are_enough():
    full = [(date(year, 7, day), 0.0) for year in range(2010, 2019) for day in range(1, 32)]
    first_of_july = 182

    assert days_from_observations([*full, (date(2019, 7, 1), 10.0)])[first_of_july] == pytest.approx(1.0)
    assert days_from_observations(full)[first_of_july] is None


def test_only_stations_have_normals_and_only_of_what_is_measured():
    def kind(query_id, parameter, target_type="fmisid"):
        return normal_kind({CONF_QUERY_ID: query_id, CONF_PARAMETER: parameter}, target_type)

    assert kind("fmi::observations::weather::simple", "t2m") == TEMPERATURE
    assert kind("fmi::observations::mareograph::instant::simple", "WLEVN2K_PT1S_INSTANT") == WATER_LEVEL_N2000
    assert kind("fmi::observations::weather::simple", "t2m", "place") is None
    assert kind("fmi::forecast::harmonie::surface::point::simple", "t2m") is None
    assert kind("fmi::observations::weather::simple", "ws_10min") is None


async def test_the_sensor_has_todays_normal_and_the_curve(hass: HomeAssistant, monkeypatch, freezer):
    await hass.config.async_set_time_zone("Europe/Helsinki")
    freezer.move_to(NOW)
    days = {**every_day(1.0), "03-10": -2.5, "03-11": -2.0}
    monkeypatch.setattr(normals, "read_normals", lambda *_: Normals(days, "computed", 1996, 2025, 12))

    await _setup(hass, monkeypatch, FakeApi(age=timedelta(minutes=5)))
    await hass.async_block_till_done(wait_background_tasks=True)

    state = hass.states.get(NORMAL_SENSOR)
    assert state.state == "-2.5"
    assert state.attributes["unit_of_measurement"] == "°C"
    assert (state.attributes["source"], state.attributes["years"], state.attributes["years_with_data"]) == ("computed", "1996–2025", 12)
    curve = state.attributes["normal"]
    assert curve[0]["time"] < dt_util.now() - timedelta(days=366)
    assert curve[-1]["time"] > dt_util.now() + timedelta(days=14)
    assert {"time": datetime(2026, 3, 10, 12, tzinfo=dt_util.get_default_time_zone()), "value": -2.5} in curve

    # The state changes at midnight in Home Assistant's time zone, not with the next read.
    freezer.move_to(datetime(2026, 3, 10, 22, 0, 1, tzinfo=UTC))
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert hass.states.get(NORMAL_SENSOR).state == "-2.0"


async def test_a_station_without_normals_gets_no_sensor(hass: HomeAssistant, monkeypatch):
    await _setup(hass, monkeypatch, FakeApi(age=timedelta(minutes=5)))
    await hass.async_block_till_done(wait_background_tasks=True)

    assert hass.states.get(NORMAL_SENSOR) is None


async def test_the_name_is_in_the_language_of_the_data(hass: HomeAssistant, monkeypatch):
    monkeypatch.setattr(normals, "read_normals", lambda *_: Normals(every_day(1.0), "fmi", 1991, 2020))

    await _setup(hass, monkeypatch, FakeApi(age=timedelta(minutes=5)), **{CONF_LANG: "fin"})
    await hass.async_block_till_done(wait_background_tasks=True)

    assert any(state.name.endswith(", normaali") for state in hass.states.async_all("sensor"))


async def test_the_normals_are_read_once_a_year_and_kept_while_fmi_is_down(hass: HomeAssistant, monkeypatch, freezer):
    freezer.move_to(NOW)
    reads = []
    failing = True

    def read(kind, station, now):
        reads.append((kind, station))
        if failing:
            raise FMIException("down")
        return Normals(every_day(float(now.year)), "fmi", 1991, 2020)

    monkeypatch.setattr(normals, "read_normals", read)
    entry = await _setup(hass, monkeypatch, FakeApi(age=timedelta(minutes=5)))
    await hass.async_block_till_done(wait_background_tasks=True)
    assert hass.states.get(NORMAL_SENSOR) is None

    coordinator = next(c for c in entry.runtime_data.coordinators if isinstance(c, normals.FMINormalCoordinator))
    failing = False
    await coordinator.async_refresh()
    await hass.async_block_till_done()
    assert hass.states.get(NORMAL_SENSOR).state == "2026.0"

    # A reload takes them from the storage.
    reads.clear()
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert hass.states.get(NORMAL_SENSOR).state == "2026.0"
    assert reads == []

    coordinator = next(c for c in entry.runtime_data.coordinators if isinstance(c, normals.FMINormalCoordinator))
    freezer.move_to(datetime(2027, 1, 2, tzinfo=UTC))
    failing = True
    await coordinator.async_refresh()
    assert coordinator.last_update_success
    assert coordinator.data.on(date(2027, 1, 2)) == 2026.0
    failing = False
    await coordinator.async_refresh()
    assert coordinator.data.on(date(2027, 1, 2)) == 2027.0

    # An answer with nothing in it leaves last year's in place, and isn't asked for again until the next year.
    freezer.move_to(datetime(2028, 1, 2, tzinfo=UTC))
    reads.clear()
    monkeypatch.setattr(normals, "read_normals", lambda *asked: reads.append(asked) or Normals())
    await coordinator.async_refresh()
    await coordinator.async_refresh()
    assert coordinator.data.on(date(2028, 1, 2)) == 2027.0
    assert len(reads) == 1


async def test_the_storage_holds_only_what_is_wanted_and_worked_out_by_the_present_rules(
    hass: HomeAssistant, hass_storage, monkeypatch, freezer
):
    freezer.move_to(NOW)
    reads = []
    monkeypatch.setattr(normals, "read_normals", lambda *asked: reads.append(asked[1]) or Normals(every_day(1.0), "fmi", 1991, 2020))
    entry = MockConfigEntry(domain=DOMAIN)
    stored = f"{DOMAIN}.normals.{entry.entry_id}"
    one, two = NormalsReader.key("1", SNOW), NormalsReader.key("2", SNOW)

    both = NormalsReader(hass, entry, {one, two})
    await both.async_get("1", SNOW)
    await both.async_get("2", SNOW)
    assert set(hass_storage[stored]["data"]["normals"]) == {one, two}

    monkeypatch.setattr(normals, "RULES", normals.RULES + 1)
    await NormalsReader(hass, entry, {one, two}).async_get("1", SNOW)
    assert reads == ["1", "2", "1"]

    both = NormalsReader(hass, entry, {one, two})
    await both.async_get("2", SNOW)
    freezer.move_to(datetime(2027, 1, 2, tzinfo=UTC))
    await NormalsReader(hass, entry, {one}).async_get("1", SNOW)
    assert set(hass_storage[stored]["data"]["normals"]) == {one}

    await async_remove_normals(hass, entry)
    assert stored not in hass_storage
