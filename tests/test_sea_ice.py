"""The websocket command behind the sea ice card: which winters it reads from FMI, and which it still has."""

from datetime import UTC, datetime

import pytest
from conftest import station
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant.common import MockConfigEntry

from custom_components.fmi_open_data.const import CONF_LANG, CONF_STRUCTURE, DOMAIN, STRUCTURE_VERSION
from custom_components.fmi_open_data.session import FMIException

SEA_ICE = "fmi::observations::seaice::manual::timevaluepair"
# FMI's whole record of a made-up station: the time, the ice and the snow on it.
RECORD = [
    (datetime(2024, 2, 1, 8, tzinfo=UTC), 40.0, 5.0),
    (datetime(2026, 1, 20, 8, tzinfo=UTC), 12.0, 2.0),
    # Only the snow was measured.
    (datetime(2026, 1, 27, 8, tzinfo=UTC), None, 5.0),
    (datetime(2026, 2, 3, 8, tzinfo=UTC), 18.0, None),
    (datetime(2027, 1, 5, 8, tzinfo=UTC), 7.0, 0.0),
]
WINTER_2025 = [
    {"time": "2026-01-20T08:00:00+00:00", "ice": 12.0, "snow": 2.0},
    {"time": "2026-02-03T08:00:00+00:00", "ice": 18.0, "snow": None},
]
WINTER_2026 = [{"time": "2027-01-05T08:00:00+00:00", "ice": 7.0, "snow": 0.0}]
# A second station, which has no ice.
OTHER_STATION = "100002"


class FakeFMI:
    """FMI with that record, and every request for a winter."""

    def __init__(self):
        self.asked: list[dict] = []
        self.fails = False

    def get_observations(self, lang, params):
        self.asked.append(params)
        if self.fails:
            raise FMIException("Timeout error")
        if params["fmisid"] == OTHER_STATION:
            return None, []
        start, end = (datetime.strptime(params[key], "%Y-%m-%d%%20%H:%M:%S").replace(tzinfo=UTC) for key in ("starttime", "endtime"))
        return None, [{"time": at, "ICE_PT1S_INSTANT": ice, "SNDICE_PT1M_AVG": snow} for at, ice, snow in RECORD if start <= at <= end]

    def years(self) -> list[str]:
        return [f"{params['starttime'][:10]} {params['endtime'][:10]}" for params in self.asked]


@pytest.fixture
def fmi(monkeypatch) -> FakeFMI:
    fake = FakeFMI()
    monkeypatch.setattr("custom_components.fmi_open_data.sea_ice.FMISession", lambda: fake)
    return fake


@pytest.fixture
async def client(hass: HomeAssistant, hass_ws_client):
    return await hass_ws_client(hass)


@pytest.fixture
def now() -> str:
    return "2027-01-10T12:00:00+00:00"


@pytest.fixture
async def entry(hass: HomeAssistant, client, monkeypatch, freezer, now) -> MockConfigEntry:
    """The station at that moment. The client has connected before the time moves, as its token would have expired."""
    freezer.move_to(now)
    monkeypatch.setattr(
        "custom_components.fmi_open_data.query_coordinator.FMISession.get_feature",
        lambda *_: (_ for _ in ()).throw(FMIException("not asked here")),
    )
    measurements = [
        {"query_id": SEA_ICE, "parameter": "ICE_PT1S_INSTANT", "label": "Ice", "unit": "cm"},
        {"query_id": "fmi::observations::weather::timevaluepair", "parameter": "t2m", "label": "Temperature", "unit": "°C"},
    ]
    entry = MockConfigEntry(
        domain=DOMAIN,
        version=3,
        data={CONF_LANG: "eng", CONF_STRUCTURE: STRUCTURE_VERSION},
        subentries_data=[
            station(*measurements, title="Example harbour", target="100001"),
            station(measurements[0], title="Example island", target=OTHER_STATION),
        ],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


def _sensor(hass: HomeAssistant, entry: MockConfigEntry, parameter: str, target: str = "100001") -> str:
    unique_id = next(
        item.unique_id
        for item in entry.runtime_data.coordinators
        if item.measurement["parameter"] == parameter and item.measurement["target"] == target
    )
    return er.async_get(hass).async_get_entity_id("sensor", DOMAIN, unique_id)


async def _ask(client, entity_id: str, **data) -> dict:
    await client.send_json_auto_id({"type": "fmi_open_data/sea_ice", "entity_id": entity_id, **data})
    return await client.receive_json()


async def test_only_this_winter_unless_more_are_asked_for(hass: HomeAssistant, client, entry, fmi):
    answer = await _ask(client, _sensor(hass, entry, "ICE_PT1S_INSTANT"))

    assert answer["result"] == {"winters": [{"winter": 2026, "measurements": WINTER_2026}]}
    # From August to now, and the station's own.
    assert fmi.years() == ["2026-08-01 2027-01-10"]
    assert fmi.asked[0]["fmisid"] == "100001"
    assert fmi.asked[0]["storedquery_id"] == SEA_ICE


async def test_a_winter_that_is_over_is_read_once(hass: HomeAssistant, client, entry, fmi):
    sensor = _sensor(hass, entry, "ICE_PT1S_INSTANT")
    answer = await _ask(client, sensor, earlier_winters=2)
    assert answer["result"]["winters"] == [
        {"winter": 2026, "measurements": WINTER_2026},
        {"winter": 2025, "measurements": WINTER_2025},
        {"winter": 2024, "measurements": []},
    ]
    assert sorted(fmi.years()) == ["2024-08-01 2025-08-01", "2025-08-01 2026-08-01", "2026-08-01 2027-01-10"]

    # The winters kept are the same for every card, however many it asks for.
    fmi.asked.clear()
    again = await _ask(client, sensor, earlier_winters=3)
    assert again["result"]["winters"][:3] == answer["result"]["winters"]
    assert again["result"]["winters"][3]["measurements"] == [{"time": "2024-02-01T08:00:00+00:00", "ice": 40.0, "snow": 5.0}]
    assert sorted(fmi.years()) == ["2023-08-01 2024-08-01", "2026-08-01 2027-01-10"]


async def test_each_station_has_winters_of_its_own(hass: HomeAssistant, client, entry, fmi):
    answer = await _ask(client, _sensor(hass, entry, "ICE_PT1S_INSTANT"), earlier_winters=1)
    assert answer["result"]["winters"][1]["measurements"] == WINTER_2025

    answer = await _ask(client, _sensor(hass, entry, "ICE_PT1S_INSTANT", OTHER_STATION), earlier_winters=1)
    assert [winter["measurements"] for winter in answer["result"]["winters"]] == [[], []]


@pytest.mark.parametrize(("now", "winters"), [("2027-07-31T23:00:00+00:00", [2026, 2025]), ("2027-08-01T01:00:00+00:00", [2027, 2026])])
async def test_the_winter_changes_in_august(hass: HomeAssistant, client, entry, fmi, winters):
    answer = await _ask(client, _sensor(hass, entry, "ICE_PT1S_INSTANT"), earlier_winters=1)
    assert [winter["winter"] for winter in answer["result"]["winters"]] == winters


async def test_a_failed_read_keeps_nothing(hass: HomeAssistant, client, entry, fmi):
    sensor = _sensor(hass, entry, "ICE_PT1S_INSTANT")
    fmi.fails = True
    answer = await _ask(client, sensor, earlier_winters=1)
    assert answer["error"] == {"code": "connection_problem", "message": "Timeout error"}

    fmi.fails = False
    answer = await _ask(client, sensor, earlier_winters=1)
    assert answer["result"]["winters"][1]["measurements"] == WINTER_2025


async def test_only_a_sea_ice_sensor_has_winters(hass: HomeAssistant, client, entry, fmi):
    temperature = _sensor(hass, entry, "t2m")
    assert (await _ask(client, temperature))["error"]["code"] == "not_supported"
    assert (await _ask(client, "sensor.nothing_here"))["error"]["code"] == "not_found"

    sensor = _sensor(hass, entry, "ICE_PT1S_INSTANT")
    await hass.config_entries.async_unload(entry.entry_id)
    assert (await _ask(client, sensor))["error"]["code"] == "not_loaded"
    assert fmi.asked == []
