"""Setting up the integration, and the stale data settings shared by every sensor."""

from datetime import timedelta

import pytest
import voluptuous as vol
from homeassistant.config_entries import SOURCE_USER
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType, InvalidData
from test_no_data import FakeApi, _setup

from custom_components.fmi_open_data.config_flow import FORECAST_FIELDS, STALE_DATA_SCHEMA
from custom_components.fmi_open_data.const import (
    CONF_FORECAST_HOURS,
    CONF_FORECAST_PAST_HOURS,
    CONF_FORECAST_STEP,
    CONF_LANG,
    CONF_NO_DATA_ISSUE,
    CONF_NO_DATA_ISSUE_HOURS,
    DOMAIN,
)


async def test_setting_up_the_integration(hass: HomeAssistant):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["type"] is FlowResultType.FORM

    result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_LANG: "fin"})
    await hass.async_block_till_done()

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "FMI"
    assert result["data"] == {CONF_LANG: "fin"}
    assert result["options"] == {CONF_NO_DATA_ISSUE: True, CONF_NO_DATA_ISSUE_HOURS: 24}


async def test_changing_the_stale_data_settings_applies_to_the_sensors(hass: HomeAssistant, monkeypatch):
    entry = await _setup(hass, monkeypatch, FakeApi(age=timedelta(hours=30)), **{CONF_NO_DATA_ISSUE_HOURS: 24})
    stale_sensor = "binary_sensor.helsinki_kaisaniemi_air_temperature_stale_data"
    assert hass.states.get(stale_sensor).state == "on"

    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {CONF_NO_DATA_ISSUE: False, CONF_NO_DATA_ISSUE_HOURS: 120}
    )
    await hass.async_block_till_done()

    assert entry.options == {CONF_NO_DATA_ISSUE: False, CONF_NO_DATA_ISSUE_HOURS: 120}
    state = hass.states.get(stale_sensor)
    assert state.state == "off"
    assert state.attributes["no_data_issue_hours"] == 120


async def test_the_stale_data_form_refuses_a_limit_of_nothing(hass: HomeAssistant, monkeypatch):
    entry = await _setup(hass, monkeypatch, FakeApi(age=timedelta(hours=1)), **{CONF_NO_DATA_ISSUE_HOURS: 24})

    result = await hass.config_entries.options.async_init(entry.entry_id)
    with pytest.raises(InvalidData):
        await hass.config_entries.options.async_configure(result["flow_id"], {CONF_NO_DATA_ISSUE: True, CONF_NO_DATA_ISSUE_HOURS: 0})

    assert entry.options[CONF_NO_DATA_ISSUE_HOURS] == 24


def test_a_stale_limit_is_at_least_an_hour():
    assert STALE_DATA_SCHEMA({CONF_NO_DATA_ISSUE: True, CONF_NO_DATA_ISSUE_HOURS: "1"})[CONF_NO_DATA_ISSUE_HOURS] == 1
    with pytest.raises(vol.Invalid):
        STALE_DATA_SCHEMA({CONF_NO_DATA_ISSUE: True, CONF_NO_DATA_ISSUE_HOURS: 0})


def test_a_forecast_may_show_no_history_but_not_be_empty():
    schema = vol.Schema(FORECAST_FIELDS)
    assert schema({CONF_FORECAST_HOURS: "1", CONF_FORECAST_PAST_HOURS: 0, CONF_FORECAST_STEP: 1}) == {
        CONF_FORECAST_HOURS: 1,
        CONF_FORECAST_PAST_HOURS: 0,
        CONF_FORECAST_STEP: 1,
    }
    for key in (CONF_FORECAST_HOURS, CONF_FORECAST_STEP):
        with pytest.raises(vol.Invalid):
            schema({CONF_FORECAST_HOURS: 36, CONF_FORECAST_PAST_HOURS: 5, CONF_FORECAST_STEP: 30, key: 0})
