"""Reading FMI's responses, from trimmed copies of real ones."""

from datetime import UTC, datetime
from pathlib import Path

import pytest

from custom_components.fmi_open_data.session import FMIException, FMISession

FIXTURES = Path(__file__).parent / "fixtures"
QUERY = {"storedquery_id": "fmi::observations::weather::simple", "fmisid": "100971"}


def _session(monkeypatch, name: str, replace: tuple[str, str] | None = None) -> FMISession:
    content = (FIXTURES / name).read_text(encoding="utf-8")
    if replace is not None:
        content = content.replace(*replace)
    monkeypatch.setattr(FMISession, "get_document", lambda self, url: content.encode())
    return FMISession()


def test_latest_value_of_the_parameter(monkeypatch):
    result = _session(monkeypatch, "fmi_feature.xml").get_feature("eng", QUERY, "t2m", get_latest=True)

    assert result["data"] == [{"time": datetime(2026, 10, 14, 17, 0, tzinfo=UTC), "value": "11.4"}]
    assert (result["latitude"], result["longitude"]) == (60.17523, 24.94459)


def test_every_value_of_the_parameter(monkeypatch):
    result = _session(monkeypatch, "fmi_feature.xml").get_feature("eng", QUERY, "WS_10MIN", get_latest=False)

    assert [item["value"] for item in result["data"]] == ["5.0", "4.6", "4.7"]


def test_nan_is_dropped(monkeypatch):
    session = _session(monkeypatch, "fmi_feature.xml", ("<BsWfs:ParameterValue>4.7<", "<BsWfs:ParameterValue>NaN<"))

    result = session.get_feature("eng", QUERY, "ws_10min", get_latest=True)

    assert result["data"] == [{"time": datetime(2026, 10, 14, 16, 50, tzinfo=UTC), "value": "4.6"}]


@pytest.mark.parametrize(("negative_as_zero", "expected"), [(True, "0.0"), (False, "-1")])
def test_negative_one_as_zero(monkeypatch, negative_as_zero: bool, expected: str):
    session = _session(monkeypatch, "fmi_feature.xml", ("<BsWfs:ParameterValue>4.7<", "<BsWfs:ParameterValue>-1<"))

    result = session.get_feature("eng", QUERY, "ws_10min", get_latest=True, negative_as_zero=negative_as_zero)

    assert result["data"][0]["value"] == expected


def test_a_missing_element_is_an_fmi_error(monkeypatch):
    session = _session(monkeypatch, "fmi_feature.xml", ("<BsWfs:Time>2026-10-14T17:00:00Z</BsWfs:Time>", ""))

    with pytest.raises(FMIException, match="BsWfs:Time"):
        session.get_feature("eng", QUERY, "t2m", get_latest=True)


def test_a_broken_response_is_an_fmi_error(monkeypatch):
    monkeypatch.setattr(FMISession, "get_document", lambda self, url: b"<html>Service unavailable")

    with pytest.raises(FMIException, match="not valid XML"):
        FMISession().get_feature("eng", QUERY, "t2m", get_latest=True)


def test_only_queries_that_take_a_station_are_listed(monkeypatch):
    queries = _session(monkeypatch, "fmi_stored_queries.xml").list_stored_queries("eng", "::simple")

    assert queries == [
        ["fmi::forecast::harmonie::surface::point::simple", "Harmonie Surface Point Weather Forecast as simple features"],
        ["fmi::observations::weather::simple", "Instantaneous Weather Observations"],
    ]


def test_stations_with_their_municipality(monkeypatch):
    stations = _session(monkeypatch, "fmi_stations.xml").list_stations("eng")

    assert [(station["id"], station["name"], station["region"]) for station in stations] == [
        ("100971", "Helsinki Kaisaniemi", "Helsinki"),
        ("101237", "Lappeenranta lentoasema", "Lappeenranta"),
        ("101786", "Oulu lentoasema", "Oulu"),
    ]
    assert isinstance(stations[0]["latitude"], float)


def test_parameter_labels_and_units(monkeypatch):
    descriptions = _session(monkeypatch, "fmi_parameters.xml").get_parameter_descriptions("eng", "fmi::observations::weather::simple")

    assert descriptions["t2m"][1] == "°C"
    assert set(descriptions) == {"t2m", "ws_10min", "r_1h"}


def test_station_coverage_says_which_station_reported_what(monkeypatch):
    # Real hourly observations around Helsinki: Harmaja, on an island, has no precipitation gauge.
    fields, stations = _session(monkeypatch, "fmi_station_coverage.xml").get_station_coverage("fin", {})

    assert len(fields) == 12
    by_name = {station["name"]: station for station in stations}
    assert set(by_name) == {"Helsinki Kaisaniemi", "Helsinki Harmaja", "Helsinki Kumpula"}
    assert by_name["Helsinki Kaisaniemi"]["id"] == "100971"
    assert by_name["Helsinki Kaisaniemi"]["measured"] == set(fields)
    assert set(fields) - by_name["Helsinki Harmaja"]["measured"] == {"PRA_PT1H_ACC", "PRI_PT1H_MAX"}


def test_simple_coverage_says_what_was_reported_where(monkeypatch):
    # Real sea surface temperatures, which FMI publishes in the ::simple form only: positions, no station ids.
    fields, measured = _session(monkeypatch, "fmi_simple_coverage.xml").get_simple_coverage("fin", {})

    assert fields == ["TWATER"]
    assert len(measured) == 10
    assert all(reported == {"TWATER"} for reported in measured.values())
    assert all(isinstance(latitude, float) and isinstance(longitude, float) for latitude, longitude in measured)


def test_a_forecasts_fixed_points_are_read_as_stations(monkeypatch):
    # The real sea level forecast over Finland: its points are under one pointMembers, and their ids are geoids,
    # some of them negative.
    fields, stations = _session(monkeypatch, "fmi_forecast_points.xml").get_station_coverage("fin", {})

    assert fields == ["SeaLevel", "SeaLevelN2000"]
    by_name = {station["name"]: station for station in stations}
    assert len(stations) == 14
    assert by_name["Hamina"]["id"] == "659169"
    assert by_name["Kemi"]["id"] == "-10017238"
    assert by_name["Hamina"]["measured"] == {"SeaLevel", "SeaLevelN2000"}


def test_a_document_is_downloaded_only_when_it_has_changed(monkeypatch):
    from types import SimpleNamespace

    sent = []

    def get(url, headers, timeout):
        sent.append(headers.get("If-None-Match"))
        if headers.get("If-None-Match") == 'W/"abc"':
            return SimpleNamespace(status_code=304, reason="Not Modified", content=b"", headers={})
        return SimpleNamespace(status_code=200, reason="OK", content=b"<feed />", headers={"ETag": 'W/"abc"'})

    monkeypatch.setattr("custom_components.fmi_open_data.session.requests.get", get)

    assert FMISession().get_changed_document("feed", None) == (b"<feed />", 'W/"abc"')
    assert FMISession().get_changed_document("feed", 'W/"abc"') is None
    assert FMISession().get_changed_document("feed", 'W/"old"') == (b"<feed />", 'W/"abc"')
    assert sent == [None, 'W/"abc"', 'W/"old"']


def test_a_failed_connection_keeps_the_coordinates_out_of_its_error(monkeypatch):
    from requests import ConnectionError as RequestsConnectionError
    from urllib3.exceptions import MaxRetryError

    url = "/wfs?request=getFeature&storedquery_id=fmi::forecast::harmonie::surface::point::simple&latlon=60.1234,24.5678"

    def get(url, headers, timeout):
        raise RequestsConnectionError(MaxRetryError(None, url, ConnectionRefusedError("Connection refused")))

    monkeypatch.setattr("custom_components.fmi_open_data.session.requests.get", get)

    with pytest.raises(FMIException) as raised:
        FMISession().get_document(f"https://opendata.fmi.fi{url}")

    assert str(raised.value) == "Communication error ConnectionError (ConnectionRefusedError)"
    # Home Assistant prints a chained error's text in the traceback.
    assert raised.value.__cause__ is None
    assert raised.value.__context__ is None


ICE_QUERY = {"storedquery_id": "fmi::observations::seaice::manual::timevaluepair", "fmisid": "100655"}


def test_the_latest_value_of_a_series(monkeypatch):
    result = _session(monkeypatch, "fmi_sea_ice.xml").get_feature("fin", ICE_QUERY, "sndice_pt1m_avg", get_latest=True)

    # The newest value is NaN and left out.
    assert result["data"] == [{"time": datetime(2026, 1, 27, 8, 0, tzinfo=UTC), "value": "5.0"}]
    assert (result["latitude"], result["longitude"]) == (60.17, 24.965)


def test_every_value_of_a_series(monkeypatch):
    result = _session(monkeypatch, "fmi_sea_ice.xml").get_feature("fin", ICE_QUERY, "ICE_PT1S_INSTANT", get_latest=False)

    assert [(item["time"].day, item["value"]) for item in result["data"]] == [(20, "12.0"), (3, "18.0")]


def test_a_series_queries_parameters_and_stations(monkeypatch):
    session = _session(monkeypatch, "fmi_sea_ice.xml")

    fields, stations = session.get_series_coverage("fin", ICE_QUERY)

    assert fields == ["ICE_PT1S_INSTANT", "SNDICE_PT1M_AVG"]
    assert [(station["id"], station["name"], station["measured"]) for station in stations] == [
        ("100655", "Helsinki pohjoissatama", {"ICE_PT1S_INSTANT", "SNDICE_PT1M_AVG"})
    ]
    assert session.list_parameters("fin", ICE_QUERY) == ["ICE_PT1S_INSTANT", "SNDICE_PT1M_AVG"]


def test_a_station_with_only_nan_has_not_measured_the_parameter(monkeypatch):
    content = (FIXTURES / "fmi_sea_ice.xml").read_text(encoding="utf-8").replace(">12.0<", ">NaN<").replace(">18.0<", ">NaN<")
    monkeypatch.setattr(FMISession, "get_document", lambda self, url: content.encode())

    _, [station] = FMISession().get_series_coverage("fin", ICE_QUERY)

    assert station["measured"] == {"SNDICE_PT1M_AVG"}
