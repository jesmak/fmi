"""The cards that come with the integration: served, and kept in the dashboards' resources."""

import logging

import pytest
from homeassistant.components.lovelace.const import LOVELACE_DATA
from homeassistant.config_entries import ConfigEntryDisabler
from homeassistant.core import HomeAssistant
from homeassistant.loader import async_get_integration
from homeassistant.setup import async_setup_component
from pytest_homeassistant.common import MockConfigEntry

from custom_components.fmi_open_data.card import CARDS
from custom_components.fmi_open_data.const import CONF_LANG, CONF_STRUCTURE, DOMAIN, STRUCTURE_VERSION

# FILE stands for the file of the card a test is about.
CARD = "/fmi_open_data/FILE"
OLD = f"{CARD}?v=4.0.0"
OLDER = f"{CARD}?v=3.9.0"
SEPARATE = "/hacsfiles/some-folder/FILE?hacstag=123456789"
OTHER = "/hacsfiles/some-card/some-card.js"
# Stands for the card's resource at the integration's current version.
CURRENT = "current"


@pytest.fixture
def card() -> str:
    """The first card, as one loop keeps the resources of them all."""
    return next(iter(CARDS))


def _other(card: str) -> str:
    return next(file for file in CARDS if file != card)


async def _url(hass: HomeAssistant, url: str, card: str) -> str:
    current = f"{CARD}?v={(await async_get_integration(hass, DOMAIN)).version}"
    return (current if url == CURRENT else url).replace("FILE", card)


def _store(hass_storage, urls: list[str]) -> None:
    """Resources as Home Assistant keeps them between starts, not yet loaded when the integration starts."""
    items = [{"id": f"resource{index}", "type": "module", "url": url} for index, url in enumerate(urls)]
    hass_storage["lovelace_resources"] = {"version": 1, "minor_version": 1, "key": "lovelace_resources", "data": {"items": items}}


async def _setup(
    hass: HomeAssistant, hass_storage, card: str, resources: list[str], yaml: bool = False, disabled: bool = False
) -> MockConfigEntry:
    """The integration with no stations or places, started with the given resources and the other card's current one."""
    urls = [*[await _url(hass, url, card) for url in resources], await _url(hass, CURRENT, _other(card))]
    if yaml:
        config = {"resource_mode": "yaml", "resources": [{"url": url, "type": "module"} for url in urls]}
        assert await async_setup_component(hass, "lovelace", {"lovelace": config})
    else:
        _store(hass_storage, urls)
        assert await async_setup_component(hass, "lovelace", {})
    entry = MockConfigEntry(
        domain=DOMAIN,
        version=3,
        data={CONF_LANG: "eng", CONF_STRUCTURE: STRUCTURE_VERSION},
        disabled_by=ConfigEntryDisabler.USER if disabled else None,
    )
    entry.add_to_hass(hass)
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    return entry


async def _all_urls(hass: HomeAssistant) -> list[str]:
    resources = hass.data[LOVELACE_DATA].resources
    await resources.async_get_info()
    return [item["url"] for item in resources.async_items()]


async def _urls(hass: HomeAssistant, card: str) -> list[str]:
    """The resources but the other card's, which nothing done to this one may touch."""
    urls = await _all_urls(hass)
    urls.remove(await _url(hass, CURRENT, _other(card)))
    return urls


def _warnings(caplog) -> list[str]:
    return [record.getMessage() for record in caplog.records if record.name.endswith(".card") and record.levelno == logging.WARNING]


@pytest.mark.parametrize(
    ("before", "after"),
    [
        # One resource of the card's own, at the current version, is kept in place of any others of its own.
        ([], [CURRENT]),
        ([OTHER], [OTHER, CURRENT]),
        ([CURRENT], [CURRENT]),
        ([OLD], [CURRENT]),
        ([CARD], [CURRENT]),
        ([OLD, CURRENT], [CURRENT]),
        ([CURRENT, OLD], [CURRENT]),
        ([OLDER, OLD], [CURRENT]),
        ([CURRENT, CURRENT], [CURRENT]),
        ([OTHER, OLD, OTHER], [OTHER, CURRENT, OTHER]),
        # The current one is the one kept, and nothing else moves.
        ([OLD, OTHER, CURRENT], [OTHER, CURRENT]),
        # The card installed on its own is left as it is.
        ([SEPARATE], [SEPARATE, CURRENT]),
        ([SEPARATE, OLD], [SEPARATE, CURRENT]),
    ],
)
async def test_storage_mode_keeps_one_resource_at_the_current_version(hass: HomeAssistant, hass_storage, caplog, card, before, after):
    await _setup(hass, hass_storage, card, before)
    assert await _urls(hass, card) == [await _url(hass, url, card) for url in after]
    # A resource already current is kept as it is, not replaced by another updated to it.
    if CURRENT in before:
        current = await _url(hass, CURRENT, card)
        ids = [item["id"] for item in hass.data[LOVELACE_DATA].resources.async_items() if item["url"] == current]
        assert ids == [f"resource{before.index(CURRENT)}"]
    # Only the card installed on its own is warned about, by its resource.
    warnings = _warnings(caplog)
    assert len(warnings) == (1 if SEPARATE in before else 0)
    separate = await _url(hass, SEPARATE, card)
    assert all(separate in warning for warning in warnings)


@pytest.mark.parametrize(
    ("resources", "asked"),
    [
        ([], "add"),
        ([OTHER], "add"),
        ([OLD], "change"),
        ([CARD], "change"),
        ([CURRENT], None),
        ([OLD, CURRENT], None),
        ([CURRENT, OLD], None),
        # Of several earlier ones, the first is the one to change.
        ([OLDER, OLD], "change"),
    ],
)
async def test_yaml_mode_is_left_alone_and_asks_for_the_current_line(hass: HomeAssistant, hass_storage, caplog, card, resources, asked):
    await _setup(hass, hass_storage, card, resources, yaml=True)
    current = await _url(hass, CURRENT, card)
    assert await _urls(hass, card) == [await _url(hass, url, card) for url in resources]
    warnings = _warnings(caplog)
    if asked is None:
        assert warnings == []
    elif asked == "add":
        assert len(warnings) == 1
        assert f"Add url: {current}, type: module to them" in warnings[0]
    else:
        assert len(warnings) == 1
        assert f"Change {await _url(hass, resources[0], card)} in them to {current}" in warnings[0]


@pytest.mark.parametrize(("resources", "count"), [([SEPARATE, CURRENT], 1), ([SEPARATE], 2)])
async def test_yaml_mode_warns_about_the_card_installed_on_its_own(hass: HomeAssistant, hass_storage, caplog, card, resources, count):
    await _setup(hass, hass_storage, card, resources, yaml=True)
    warnings = _warnings(caplog)
    assert len(warnings) == count
    assert await _url(hass, SEPARATE, card) in warnings[0]
    if count == 2:
        assert f"Add url: {await _url(hass, CURRENT, card)}, type: module to them" in warnings[1]


async def test_removing_the_integration_in_yaml_mode_asks_to_remove_its_lines(hass: HomeAssistant, hass_storage, caplog, card):
    entry = await _setup(hass, hass_storage, card, [OTHER, OLD, SEPARATE, CURRENT], yaml=True)
    before = await _all_urls(hass)
    caplog.clear()
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert await _all_urls(hass) == before
    lines = [await _url(hass, OLD, card), await _url(hass, CURRENT, card), await _url(hass, CURRENT, _other(card))]
    warnings = _warnings(caplog)
    assert len(warnings) == 3
    assert all(f"Remove {line} from them" in warning for line, warning in zip(lines, warnings, strict=True))


@pytest.mark.parametrize("disabled", [False, True], ids=["set up", "disabled since the start"])
async def test_removing_the_integration_removes_its_resources_only(hass: HomeAssistant, hass_storage, card, disabled):
    entry = await _setup(hass, hass_storage, card, [OTHER, OLD, SEPARATE, CURRENT], disabled=disabled)
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert await _all_urls(hass) == [OTHER, await _url(hass, SEPARATE, card)]


async def test_every_card_gets_a_resource(hass: HomeAssistant, hass_storage):
    _store(hass_storage, [])
    assert await async_setup_component(hass, "lovelace", {})
    MockConfigEntry(domain=DOMAIN, version=3, data={CONF_LANG: "eng", CONF_STRUCTURE: STRUCTURE_VERSION}).add_to_hass(hass)
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    assert await _all_urls(hass) == [await _url(hass, CURRENT, card) for card in CARDS]


@pytest.mark.parametrize("card", CARDS)
async def test_the_card_is_served(hass: HomeAssistant, hass_storage, hass_client, card):
    await _setup(hass, hass_storage, card, [])
    response = await (await hass_client()).get(await _url(hass, CURRENT, card))
    assert response.status == 200
    assert card.removesuffix(".js") in await response.text()
