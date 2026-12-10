"""Lightning near a place: reading FMI's strikes, the circle around the place, the sensors and the strike entities."""

import json
from datetime import datetime, timedelta
from pathlib import Path

import pytest
from conftest import place
from homeassistant.config_entries import SOURCE_RECONFIGURE
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant.common import MockConfigEntry, async_fire_time_changed
from test_warning_entities import FakeApi as FakeFeed
from test_weather import NOW, TAMPERE

from custom_components.fmi_open_data.const import (
    CONF_LABEL,
    CONF_LANG,
    CONF_LIGHTNING,
    CONF_LOCATION,
    CONF_STRUCTURE,
    CONF_WARNING_TYPES,
    CONF_WEATHER,
    DOMAIN,
    STRUCTURE_VERSION,
    SUBENTRY_PLACE,
)
from custom_components.fmi_open_data.diagnostics import async_get_config_entry_diagnostics
from custom_components.fmi_open_data.lightning import bearing, bounding_box, strikes_near
from custom_components.fmi_open_data.session import FMIException, FMISession

FIXTURES = Path(__file__).parent / "fixtures"
STRIKES = (FIXTURES / "fmi_lightning.xml").read_bytes()
NO_STRIKES = (FIXTURES / "fmi_lightning_none.xml").read_bytes()
LIGHTNING = {"radius_km": 50, "window_minutes": 60, "strikes": True}
NOW_TIME = datetime.fromisoformat(NOW)


class FakeSession(FMISession):
    """Serves one of the fixtures, or fails, and remembers what was asked."""

    def __init__(self):
        super().__init__()
        self.document = STRIKES
        self.failing = False
        self.urls: list[str] = []

    def get_document(self, url: str) -> bytes:
        self.urls.append(url)
        if self.failing:
            raise FMIException("Timeout error")
        return self.document


@pytest.fixture
def session(monkeypatch) -> FakeSession:
    session = FakeSession()
    monkeypatch.setattr("custom_components.fmi_open_data.lightning.FMISession", lambda: session)
    return session


async def _setup(hass: HomeAssistant, freezer, lightning=LIGHTNING) -> MockConfigEntry:
    freezer.move_to(NOW)
    entry = MockConfigEntry(
        domain=DOMAIN,
        version=3,
        data={CONF_LANG: "fin", CONF_STRUCTURE: STRUCTURE_VERSION},
        subentries_data=[place("Tampere", TAMPERE["latitude"], TAMPERE["longitude"], warning_types=[], lightning=lightning)],
    )
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def _next_read(hass: HomeAssistant, freezer, minutes: int = 1) -> None:
    freezer.tick(timedelta(minutes=minutes))
    async_fire_time_changed(hass)
    # A scheduled refresh runs as a background task, with its read in the executor, which is not waited for otherwise.
    await hass.async_block_till_done(wait_background_tasks=True)


def _strike_entities(hass: HomeAssistant) -> list:
    return hass.states.async_all("geo_location")


def test_every_strike_is_read_with_its_place():
    rows = FakeSession().get_positioned_coverage("eng", {})

    assert len(rows) == 4
    assert rows[0] == {
        "time": NOW_TIME - timedelta(minutes=5),
        "latitude": 61.5879,
        "longitude": 23.7608,
        "multiplicity": 1,
        "peak_current": -12.0,
        "cloud_indicator": 0,
        "ellipse_major": 0.2,
    }


def test_no_strikes_is_no_rows():
    session = FakeSession()
    session.document = NO_STRIKES

    assert session.get_positioned_coverage("eng", {}) == []


def test_only_the_strikes_within_the_radius_count_newest_first():
    rows = FakeSession().get_positioned_coverage("eng", {})

    strikes = strikes_near(rows, TAMPERE["latitude"], TAMPERE["longitude"], 50)

    # The one 80 km south and the one in the box's corner, about 60 km away, are left out.
    assert [(strike.distance_km, strike.bearing, strike.cloud) for strike in strikes] == [(10.0, 0, False), (40.1, 90, True)]
    assert strikes[0].time > strikes[1].time
    assert strikes[1].multiplicity == 2
    assert strikes[1].peak_current == 8.4


def test_the_box_holds_the_circle():
    west, south, east, north = (float(value) for value in bounding_box(61.5, 23.76, 50).split(","))

    assert north - 61.5 == pytest.approx(0.449, abs=0.001)
    assert 61.5 - south == pytest.approx(0.449, abs=0.001)
    # A degree of longitude is about 53 km at this latitude.
    assert east - 23.76 == pytest.approx(0.94, abs=0.01)
    assert 23.76 - west == pytest.approx(0.94, abs=0.01)


def test_bearings_go_clockwise_from_north():
    assert bearing(61.5, 23.76, 62.0, 23.76) == pytest.approx(0)
    assert bearing(61.5, 23.76, 61.0, 23.76) == pytest.approx(180)
    assert bearing(61.5, 23.76, 61.5, 23.0) == pytest.approx(270, abs=1)


async def test_the_sensors_and_strikes_of_a_place(hass: HomeAssistant, freezer, session: FakeSession):
    await _setup(hass, freezer)

    nearest = hass.states.get("sensor.tampere_nearest_lightning")
    assert float(nearest.state) == 10.0
    assert nearest.attributes["unit_of_measurement"] == "km"
    assert nearest.attributes["bearing"] == 0
    assert nearest.attributes["cloud"] is False
    count = hass.states.get("sensor.tampere_lightning_strikes")
    assert count.state == "2"
    assert count.attributes["ground_strikes"] == 1
    assert count.attributes["cloud_strikes"] == 1
    latest = hass.states.get("sensor.tampere_latest_lightning")
    assert datetime.fromisoformat(latest.state) == NOW_TIME - timedelta(minutes=5)

    strikes = sorted(_strike_entities(hass), key=lambda state: float(state.state))
    assert [float(state.state) for state in strikes] == [10.0, 40.1]
    assert strikes[0].attributes["source"] == DOMAIN
    assert strikes[0].attributes["publication_date"] == NOW_TIME - timedelta(minutes=5)
    assert strikes[0].attributes["friendly_name"] == "Lightning strike"

    [url] = session.urls
    assert "storedquery_id=fmi::observations::lightning::multipointcoverage" in url
    assert "starttime=2026-10-15%2014:30:00" in url
    assert "endtime=2026-10-15%2015:30:00" in url
    assert "bbox=" in url


async def test_strikes_that_leave_the_window_go_but_the_latest_stays(hass: HomeAssistant, freezer, session: FakeSession):
    await _setup(hass, freezer)
    session.document = NO_STRIKES

    await _next_read(hass, freezer)

    assert hass.states.get("sensor.tampere_nearest_lightning").state == "unknown"
    assert hass.states.get("sensor.tampere_lightning_strikes").state == "0"
    assert datetime.fromisoformat(hass.states.get("sensor.tampere_latest_lightning").state) == NOW_TIME - timedelta(minutes=5)
    assert _strike_entities(hass) == []


async def test_a_failed_read_keeps_the_strikes_for_a_while(hass: HomeAssistant, freezer, session: FakeSession):
    await _setup(hass, freezer)
    session.failing = True

    await _next_read(hass, freezer)
    assert hass.states.get("sensor.tampere_lightning_strikes").state == "2"
    assert len(_strike_entities(hass)) == 2

    await _next_read(hass, freezer, minutes=10)
    assert hass.states.get("sensor.tampere_lightning_strikes").state == "unavailable"
    assert _strike_entities(hass) == []


async def test_only_the_newest_strikes_get_an_entity(hass: HomeAssistant, freezer, session: FakeSession, monkeypatch):
    monkeypatch.setattr("custom_components.fmi_open_data.geo_location.MAX_STRIKE_ENTITIES", 1)

    await _setup(hass, freezer)

    [strike] = _strike_entities(hass)
    assert float(strike.state) == 10.0


async def test_strike_entities_are_optional_and_never_registered(hass: HomeAssistant, freezer, session: FakeSession):
    entry = await _setup(hass, freezer, lightning={**LIGHTNING, "strikes": False})

    assert _strike_entities(hass) == []
    assert hass.states.get("sensor.tampere_lightning_strikes").state == "2"
    registered = er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)
    assert {entity.domain for entity in registered} == {"sensor"}


async def test_the_latest_strike_is_kept_over_a_restart(hass: HomeAssistant, freezer, session: FakeSession):
    from homeassistant.core import State
    from pytest_homeassistant.common import mock_restore_cache_with_extra_data

    earlier = NOW_TIME - timedelta(days=2)
    mock_restore_cache_with_extra_data(
        hass,
        [
            (
                State("sensor.tampere_latest_lightning", earlier.isoformat()),
                {
                    "native_value": {"__type": "<class 'datetime.datetime'>", "isoformat": earlier.isoformat()},
                    "native_unit_of_measurement": None,
                },
            )
        ],
    )
    session.document = NO_STRIKES

    await _setup(hass, freezer)

    assert datetime.fromisoformat(hass.states.get("sensor.tampere_latest_lightning").state) == earlier


async def test_the_latest_strike_is_kept_when_fmi_is_down_at_start(hass: HomeAssistant, freezer, session: FakeSession):
    from homeassistant.core import State
    from homeassistant.helpers.restore_state import async_get as restore_state
    from pytest_homeassistant.common import mock_restore_cache_with_extra_data

    earlier = NOW_TIME - timedelta(days=2)
    mock_restore_cache_with_extra_data(
        hass,
        [
            (
                State("sensor.tampere_latest_lightning", earlier.isoformat()),
                {
                    "native_value": {"__type": "<class 'datetime.datetime'>", "isoformat": earlier.isoformat()},
                    "native_unit_of_measurement": None,
                },
            )
        ],
    )
    session.failing = True

    await _setup(hass, freezer)

    assert hass.states.get("sensor.tampere_latest_lightning").state == "unavailable"
    [stored] = [
        state for state in restore_state(hass).async_get_stored_states() if state.state.entity_id == "sensor.tampere_latest_lightning"
    ]
    assert stored.extra_data.as_dict()["native_value"]["isoformat"] == earlier.isoformat()


async def test_switching_lightning_off_removes_its_sensors(hass: HomeAssistant, freezer, session: FakeSession, monkeypatch):
    # The place follows the wind warnings instead, as a place has to follow something.
    monkeypatch.setattr("custom_components.fmi_open_data.warning_coordinator.FMISession", lambda: FakeFeed([]))
    entry = await _setup(hass, freezer)
    [subentry] = entry.subentries.values()

    result = await hass.config_entries.subentries.async_init(
        (entry.entry_id, SUBENTRY_PLACE), context={"source": SOURCE_RECONFIGURE, "subentry_id": subentry.subentry_id}
    )
    result = await hass.config_entries.subentries.async_configure(
        result["flow_id"],
        {
            CONF_LOCATION: {**TAMPERE, "radius": 0},
            CONF_LABEL: "Tampere",
            CONF_WEATHER: False,
            CONF_WARNING_TYPES: ["wind"],
            CONF_LIGHTNING: {"enabled": False, "radius_km": 50, "window_minutes": 60, "strikes": True},
        },
    )
    await hass.async_block_till_done()

    assert result["reason"] == "reconfigure_successful"
    assert entry.subentries[subentry.subentry_id].data[CONF_LIGHTNING] is None
    registry = er.async_get(hass)
    assert registry.async_get("sensor.tampere_lightning_strikes") is None
    assert registry.async_get("sensor.tampere_nearest_lightning") is None
    assert _strike_entities(hass) == []


async def test_switching_the_strikes_off_keeps_the_sensors(hass: HomeAssistant, freezer, session: FakeSession):
    entry = await _setup(hass, freezer)
    [subentry] = entry.subentries.values()
    assert len(_strike_entities(hass)) == 2

    result = await hass.config_entries.subentries.async_init(
        (entry.entry_id, SUBENTRY_PLACE), context={"source": SOURCE_RECONFIGURE, "subentry_id": subentry.subentry_id}
    )
    result = await hass.config_entries.subentries.async_configure(
        result["flow_id"],
        {
            CONF_LOCATION: {**TAMPERE, "radius": 0},
            CONF_LABEL: "Tampere",
            CONF_WEATHER: False,
            CONF_WARNING_TYPES: [],
            CONF_LIGHTNING: {"enabled": True, "radius_km": 50, "window_minutes": 60, "strikes": False},
        },
    )
    await hass.async_block_till_done()

    assert result["reason"] == "reconfigure_successful"
    assert _strike_entities(hass) == []
    assert hass.states.get("sensor.tampere_lightning_strikes").state == "2"


async def test_two_places_each_get_their_own_strike_entities(hass: HomeAssistant, freezer, session: FakeSession):
    freezer.move_to(NOW)
    entry = MockConfigEntry(
        domain=DOMAIN,
        version=3,
        data={CONF_LANG: "fin", CONF_STRUCTURE: STRUCTURE_VERSION},
        subentries_data=[
            place("Tampere", TAMPERE["latitude"], TAMPERE["longitude"], warning_types=[], lightning=LIGHTNING),
            place("Nokia", 61.48, 23.5, warning_types=[], lightning=LIGHTNING),
        ],
    )
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    assert hass.states.get("sensor.tampere_lightning_strikes").state == "2"
    # The strike 10 km north of Tampere is within both places' radius.
    assert hass.states.get("sensor.nokia_lightning_strikes").state == "1"
    assert len({state.entity_id for state in _strike_entities(hass)}) == 3


async def test_a_place_can_follow_lightning_alone(hass: HomeAssistant, freezer, session: FakeSession):
    entry = await _setup(hass, freezer, lightning=None)
    [subentry] = entry.subentries.values()

    result = await hass.config_entries.subentries.async_init(
        (entry.entry_id, SUBENTRY_PLACE), context={"source": SOURCE_RECONFIGURE, "subentry_id": subentry.subentry_id}
    )
    result = await hass.config_entries.subentries.async_configure(
        result["flow_id"],
        {
            CONF_LOCATION: {**TAMPERE, "radius": 0},
            CONF_LABEL: "Tampere",
            CONF_WEATHER: False,
            CONF_WARNING_TYPES: [],
            CONF_LIGHTNING: {"enabled": True, "radius_km": 25.0, "window_minutes": 120.0, "strikes": False},
        },
    )
    await hass.async_block_till_done()

    assert result["reason"] == "reconfigure_successful"
    stored = entry.subentries[subentry.subentry_id].data[CONF_LIGHTNING]
    assert stored == {"radius_km": 25, "window_minutes": 120, "strikes": False}
    # Whole numbers, as the form's numbers come as floats and would show as 25.0 in it.
    assert type(stored["radius_km"]) is int
    assert type(stored["window_minutes"]) is int
    # Only the strike 10 km away is within 25 km.
    assert hass.states.get("sensor.tampere_lightning_strikes").state == "1"
    assert hass.states.get("sensor.tampere_lightning_strikes").attributes["window_minutes"] == 120


async def test_the_diagnostics_count_the_strikes_without_their_places(hass: HomeAssistant, freezer, session: FakeSession):
    entry = await _setup(hass, freezer)

    diagnostics = await async_get_config_entry_diagnostics(hass, entry)

    [place] = diagnostics["subentries"]
    [lightning] = [coordinator for coordinator in place["coordinators"] if coordinator["kind"] == "lightning"]
    assert set(lightning["data"]) == {"strikes", "latest"}
    assert lightning["data"]["strikes"] == int(hass.states.get("sensor.tampere_lightning_strikes").state)
    assert lightning["data"]["latest"] is not None
    text = json.dumps(diagnostics)
    for private in ["61.58", "23.76", "distance", "bearing"]:
        assert private not in text, private
