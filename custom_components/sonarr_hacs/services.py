from __future__ import annotations

import voluptuous as vol
from homeassistant.core import HomeAssistant, ServiceCall

from .const import DOMAIN

_MONITOR_SCOPES = [
    "all", "future", "missing", "existing",
    "firstSeason", "latestSeason", "none",
]

_ADD_SCHEMA = vol.Schema({
    vol.Required("entry_id"): str,
    vol.Required("tvdb_id"): int,
    vol.Required("title"): str,
    vol.Required("quality_profile_id"): int,
    vol.Required("root_folder"): str,
    vol.Optional("monitor", default="all"): vol.In(_MONITOR_SCOPES),
    vol.Optional("monitored", default=True): bool,
})

_DELETE_SCHEMA = vol.Schema({
    vol.Required("entry_id"): str,
    vol.Required("series_id"): int,
    vol.Optional("delete_files", default=False): bool,
})

_REFRESH_SCHEMA = vol.Schema({
    vol.Required("entry_id"): str,
})

_TOGGLE_MONITORED_SCHEMA = vol.Schema({
    vol.Required("entry_id"): str,
    vol.Required("series_id"): int,
    vol.Required("monitored"): bool,
    vol.Optional("season_number"): int,
})

_TRIGGER_SEARCH_SCHEMA = vol.Schema({
    vol.Required("entry_id"): str,
    vol.Required("series_id"): int,
    vol.Optional("season_number"): int,
})


def async_register_services(hass: HomeAssistant) -> None:
    async def handle_add_series(call: ServiceCall) -> None:
        coordinator = hass.data[DOMAIN].get(call.data["entry_id"])
        if coordinator is None:
            return
        await coordinator.api.add_series({
            "tvdbId": call.data["tvdb_id"],
            "title": call.data["title"],
            "qualityProfileId": call.data["quality_profile_id"],
            "rootFolderPath": call.data["root_folder"],
            "monitored": call.data["monitored"],
            "seasonFolder": True,
            "seriesType": "standard",
            "addOptions": {
                "monitor": call.data["monitor"],
                "searchForMissingEpisodes": True,
            },
        })
        await coordinator.async_request_refresh()

    async def handle_delete_series(call: ServiceCall) -> None:
        coordinator = hass.data[DOMAIN].get(call.data["entry_id"])
        if coordinator is None:
            return
        await coordinator.api.delete_series(
            call.data["series_id"], delete_files=call.data["delete_files"]
        )
        await coordinator.async_request_refresh()

    async def handle_refresh_library(call: ServiceCall) -> None:
        coordinator = hass.data[DOMAIN].get(call.data["entry_id"])
        if coordinator is None:
            return
        await coordinator.async_request_refresh()

    async def handle_toggle_monitored(call: ServiceCall) -> None:
        coordinator = hass.data[DOMAIN].get(call.data["entry_id"])
        if coordinator is None:
            return
        season_number = call.data.get("season_number")
        if season_number is None:
            await coordinator.api.toggle_series_monitored(
                call.data["series_id"], call.data["monitored"]
            )
        else:
            await coordinator.api.toggle_season_monitored(
                call.data["series_id"], season_number, call.data["monitored"]
            )
        # Refresh synchronously (not the debounced request_refresh) so the card
        # re-reads the updated monitored state immediately instead of stale data.
        await coordinator.async_refresh()

    async def handle_trigger_search(call: ServiceCall) -> None:
        coordinator = hass.data[DOMAIN].get(call.data["entry_id"])
        if coordinator is None:
            return
        season_number = call.data.get("season_number")
        if season_number is None:
            await coordinator.api.trigger_series_search(call.data["series_id"])
        else:
            await coordinator.api.trigger_season_search(call.data["series_id"], season_number)

    hass.services.async_register(DOMAIN, "add_series", handle_add_series, _ADD_SCHEMA)
    hass.services.async_register(DOMAIN, "delete_series", handle_delete_series, _DELETE_SCHEMA)
    hass.services.async_register(DOMAIN, "refresh_library", handle_refresh_library, _REFRESH_SCHEMA)
    hass.services.async_register(DOMAIN, "toggle_monitored", handle_toggle_monitored, _TOGGLE_MONITORED_SCHEMA)
    hass.services.async_register(DOMAIN, "trigger_search", handle_trigger_search, _TRIGGER_SEARCH_SCHEMA)
