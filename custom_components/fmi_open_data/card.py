"""The dashboard cards, which come with the integration.

The integration serves them from its own folder and adds them to the dashboards' resources, with its version in the URL,
so a browser fetches them again after an upgrade although the files are cached for a month.
"""

import logging
from pathlib import Path

from homeassistant.components.http import StaticPathConfig
from homeassistant.components.lovelace.const import LOVELACE_DATA
from homeassistant.components.lovelace.resources import ResourceStorageCollection
from homeassistant.core import HomeAssistant
from homeassistant.loader import async_get_integration

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

URL_BASE = f"/{DOMAIN}"
# Each card's file, and what the log calls it.
CARDS = {"fmi-warnings-card.js": "warnings card", "fmi-sea-ice-card.js": "sea ice card"}


async def async_serve_cards(hass: HomeAssistant) -> None:
    await hass.http.async_register_static_paths([StaticPathConfig(URL_BASE, str(Path(__file__).parent / "www"))])


async def async_add_card_resources(hass: HomeAssistant) -> None:
    version = (await async_get_integration(hass, DOMAIN)).version
    resources = hass.data[LOVELACE_DATA].resources
    if isinstance(resources, ResourceStorageCollection):
        # Loads the stored resources, if nothing has yet.
        await resources.async_get_info()
    for file, name in CARDS.items():
        await _async_add(resources, file, name, f"{URL_BASE}/{file}?v={version}")


async def _async_add(resources, file: str, name: str, url: str) -> None:
    items = resources.async_items()
    path = _path(url)
    for item in items:
        if _path(item["url"]).endswith(f"/{file}") and _path(item["url"]) != path:
            _LOGGER.warning(
                "The FMI %s now comes with the integration. Remove the card installed on its own, and its "
                "dashboard resource %s, so that only the integration's version is loaded",
                name,
                item["url"],
            )

    # Earlier versions' resources of the card, and copies, which a hand-edited list can have.
    ours = [item for item in items if _path(item["url"]) == path]
    current = next((item for item in ours if item["url"] == url), None)
    if not isinstance(resources, ResourceStorageCollection):
        if current is not None:
            return
        if ours:
            _LOGGER.warning(
                "Dashboard resources are set in YAML, so the FMI %s can't update itself. Change %s in them to %s", name, ours[0]["url"], url
            )
        else:
            _LOGGER.warning(
                "Dashboard resources are set in YAML, so the FMI %s can't add itself. Add url: %s, type: module to them", name, url
            )
        return

    if not ours:
        await resources.async_create_item({"res_type": "module", "url": url})
        return
    kept = current or ours[0]
    if kept["url"] != url:
        await resources.async_update_item(kept["id"], {"url": url})
    for item in ours:
        if item is not kept:
            await resources.async_delete_item(item["id"])


async def async_remove_card_resources(hass: HomeAssistant) -> None:
    resources = hass.data[LOVELACE_DATA].resources
    names = {f"{URL_BASE}/{file}": name for file, name in CARDS.items()}
    if not isinstance(resources, ResourceStorageCollection):
        # Nothing serves the cards once the integration is gone, so a line left behind fails on every dashboard.
        for item in resources.async_items():
            if name := names.get(_path(item["url"])):
                _LOGGER.warning(
                    "Dashboard resources are set in YAML, so the FMI %s can't remove itself. Remove %s from them", name, item["url"]
                )
        return
    await resources.async_get_info()
    for item in list(resources.async_items()):
        if _path(item["url"]) in names:
            await resources.async_delete_item(item["id"])


def _path(url: str) -> str:
    return url.split("?", 1)[0]
