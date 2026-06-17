# custom_components/sonarr_hacs/websocket_api.py
from __future__ import annotations

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant

from .const import DOMAIN


def async_register_commands(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_get_series)
    websocket_api.async_register_command(hass, ws_search_series)
    websocket_api.async_register_command(hass, ws_get_config)


def _missing_count(series: dict) -> int:
    stats = series.get("statistics", {})
    return max(0, stats.get("episodeCount", 0) - stats.get("episodeFileCount", 0))


def _is_available(series: dict, missing: int) -> bool:
    """A series is available only if it has downloaded episodes and none are
    missing. Requiring a file guards the edge case where every season is
    unmonitored (episodeCount drops to 0, so missing is 0) but nothing is
    actually downloaded — that must not read as available."""
    stats = series.get("statistics", {})
    return bool(series.get("monitored")) and stats.get("episodeFileCount", 0) > 0 and missing == 0


@websocket_api.websocket_command({
    vol.Required("type"): "sonarr_hacs/get_series",
    vol.Required("entry_id"): str,
    vol.Optional("search"): str,
    vol.Optional("filter"): vol.In(["available", "missing", "downloading", "unmonitored"]),
    vol.Optional("sort"): vol.In(["title", "added", "year", "status"]),
})
@websocket_api.async_response
async def ws_get_series(hass: HomeAssistant, connection, msg: dict) -> None:
    coordinator = hass.data.get(DOMAIN, {}).get(msg["entry_id"])
    if coordinator is None:
        connection.send_error(msg["id"], "not_found", "Config entry not found")
        return

    queue = coordinator.data.get("queue", [])
    queue_series_ids = {item.get("seriesId") for item in queue}
    queue_by_series: dict[int, list] = {}
    for item in queue:
        queue_by_series.setdefault(item.get("seriesId"), []).append(item)

    series_list = []
    for s in coordinator.data["series"]:
        sid = s["id"]
        missing = _missing_count(s)
        item = {
            **s,
            "inQueue": sid in queue_series_ids,
            "missingCount": missing,
            "available": _is_available(s, missing),
        }
        if sid in queue_by_series:
            q = queue_by_series[sid]
            item["queueItem"] = {
                "size": sum(x.get("size", 0) for x in q),
                "sizeleft": sum(x.get("sizeleft", 0) for x in q),
                "timeleft": q[0].get("timeleft"),
                "status": q[0].get("status", ""),
                "episodes": len(q),
            }
        series_list.append(item)

    search = msg.get("search", "").lower()
    if search:
        series_list = [s for s in series_list if search in s.get("title", "").lower()]

    filter_val = msg.get("filter")
    if filter_val == "available":
        series_list = [s for s in series_list if s["available"]]
    elif filter_val == "missing":
        series_list = [s for s in series_list if s.get("monitored") and not s["available"]]
    elif filter_val == "downloading":
        series_list = [s for s in series_list if s["inQueue"]]
    elif filter_val == "unmonitored":
        series_list = [s for s in series_list if not s.get("monitored")]

    sort = msg.get("sort", "added")
    if sort == "title":
        series_list.sort(key=lambda s: s.get("title", "").lower())
    elif sort == "year":
        series_list.sort(key=lambda s: s.get("year", 0), reverse=True)
    elif sort == "status":
        series_list.sort(key=lambda s: s["available"], reverse=True)
    elif sort == "added":
        series_list.sort(key=lambda s: s.get("added", ""), reverse=True)

    connection.send_result(msg["id"], {"series": series_list})


@websocket_api.websocket_command({
    vol.Required("type"): "sonarr_hacs/search_series",
    vol.Required("entry_id"): str,
    vol.Required("term"): str,
})
@websocket_api.async_response
async def ws_search_series(hass: HomeAssistant, connection, msg: dict) -> None:
    coordinator = hass.data.get(DOMAIN, {}).get(msg["entry_id"])
    if coordinator is None:
        connection.send_error(msg["id"], "not_found", "Config entry not found")
        return

    try:
        results = await coordinator.api.search_series(msg["term"])
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "sonarr_error", str(err))
        return
    library_tvdb_ids = {s["tvdbId"] for s in coordinator.data["series"]}
    for result in results:
        result["inLibrary"] = result.get("tvdbId") in library_tvdb_ids

    connection.send_result(msg["id"], {"results": results})


@websocket_api.websocket_command({
    vol.Required("type"): "sonarr_hacs/get_config",
    vol.Required("entry_id"): str,
})
@websocket_api.async_response
async def ws_get_config(hass: HomeAssistant, connection, msg: dict) -> None:
    coordinator = hass.data.get(DOMAIN, {}).get(msg["entry_id"])
    if coordinator is None:
        connection.send_error(msg["id"], "not_found", "Config entry not found")
        return

    connection.send_result(msg["id"], {
        "quality_profiles": coordinator.data["quality_profiles"],
        "root_folders": coordinator.data["root_folders"],
    })
