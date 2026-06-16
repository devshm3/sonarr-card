# tests/test_websocket_api.py
from unittest.mock import AsyncMock, MagicMock
import pytest
from custom_components.sonarr_hacs.const import DOMAIN
from custom_components.sonarr_hacs import websocket_api
from tests.conftest import MOCK_SERIES, MOCK_QUALITY_PROFILE, MOCK_ROOT_FOLDER


def _complete_series():
    # episodeFileCount == episodeCount → no missing
    s = {**MOCK_SERIES, "id": 1, "title": "Complete Show", "monitored": True}
    s["statistics"] = {**MOCK_SERIES["statistics"], "episodeCount": 10, "episodeFileCount": 10}
    return s


def _missing_series():
    s = {**MOCK_SERIES, "id": 2, "title": "Missing Show", "tvdbId": 222, "monitored": True}
    s["statistics"] = {**MOCK_SERIES["statistics"], "episodeCount": 10, "episodeFileCount": 6}
    return s


def _unmonitored_series():
    s = {**MOCK_SERIES, "id": 3, "title": "Unmon Show", "tvdbId": 333, "monitored": False}
    s["statistics"] = {**MOCK_SERIES["statistics"], "episodeCount": 10, "episodeFileCount": 0}
    return s


@pytest.fixture
async def ws_client(hass, hass_ws_client):
    coordinator = MagicMock()
    coordinator.data = {
        "series": [_complete_series(), _missing_series(), _unmonitored_series()],
        "quality_profiles": [MOCK_QUALITY_PROFILE],
        "root_folders": [MOCK_ROOT_FOLDER],
        "queue": [{"seriesId": 2, "episodeId": 50, "size": 1000, "sizeleft": 400, "timeleft": "00:10:00", "status": "downloading"}],
    }
    coordinator.api = MagicMock()
    coordinator.api.search_series = AsyncMock(return_value=[{"tvdbId": 999, "title": "New Show"}])
    hass.data.setdefault(DOMAIN, {})
    hass.data[DOMAIN]["test_entry_id"] = coordinator
    websocket_api.async_register_commands(hass)
    return await hass_ws_client(hass)


async def test_get_series_returns_all(ws_client):
    await ws_client.send_json({"id": 1, "type": "sonarr_hacs/get_series", "entry_id": "test_entry_id"})
    msg = await ws_client.receive_json()
    assert msg["success"] is True
    assert len(msg["result"]["series"]) == 3


async def test_get_series_annotates_in_queue_and_missing(ws_client):
    await ws_client.send_json({"id": 2, "type": "sonarr_hacs/get_series", "entry_id": "test_entry_id"})
    msg = await ws_client.receive_json()
    by_id = {s["id"]: s for s in msg["result"]["series"]}
    assert by_id[2]["inQueue"] is True
    assert by_id[2]["missingCount"] == 4
    assert by_id[1]["inQueue"] is False
    assert by_id[1]["missingCount"] == 0


async def test_get_series_filter_available(ws_client):
    await ws_client.send_json({"id": 3, "type": "sonarr_hacs/get_series", "entry_id": "test_entry_id", "filter": "available"})
    msg = await ws_client.receive_json()
    ids = {s["id"] for s in msg["result"]["series"]}
    assert ids == {1}  # only the complete, monitored series


async def test_get_series_filter_missing(ws_client):
    await ws_client.send_json({"id": 4, "type": "sonarr_hacs/get_series", "entry_id": "test_entry_id", "filter": "missing"})
    msg = await ws_client.receive_json()
    ids = {s["id"] for s in msg["result"]["series"]}
    assert ids == {2}


async def test_get_series_filter_downloading(ws_client):
    await ws_client.send_json({"id": 5, "type": "sonarr_hacs/get_series", "entry_id": "test_entry_id", "filter": "downloading"})
    msg = await ws_client.receive_json()
    ids = {s["id"] for s in msg["result"]["series"]}
    assert ids == {2}


async def test_get_series_filter_unmonitored(ws_client):
    await ws_client.send_json({"id": 6, "type": "sonarr_hacs/get_series", "entry_id": "test_entry_id", "filter": "unmonitored"})
    msg = await ws_client.receive_json()
    ids = {s["id"] for s in msg["result"]["series"]}
    assert ids == {3}


async def test_get_series_search_filters_by_title(ws_client):
    await ws_client.send_json({"id": 7, "type": "sonarr_hacs/get_series", "entry_id": "test_entry_id", "search": "missing"})
    msg = await ws_client.receive_json()
    assert [s["id"] for s in msg["result"]["series"]] == [2]


async def test_get_series_unknown_entry_errors(ws_client):
    await ws_client.send_json({"id": 8, "type": "sonarr_hacs/get_series", "entry_id": "nope"})
    msg = await ws_client.receive_json()
    assert msg["success"] is False


async def test_search_series_marks_in_library(ws_client):
    await ws_client.send_json({"id": 9, "type": "sonarr_hacs/search_series", "entry_id": "test_entry_id", "term": "new"})
    msg = await ws_client.receive_json()
    assert msg["success"] is True
    assert msg["result"]["results"][0]["tvdbId"] == 999
    assert msg["result"]["results"][0]["inLibrary"] is False


async def test_get_config_returns_profiles_and_folders(ws_client):
    await ws_client.send_json({"id": 10, "type": "sonarr_hacs/get_config", "entry_id": "test_entry_id"})
    msg = await ws_client.receive_json()
    assert msg["result"]["quality_profiles"][0]["name"] == "HD-1080p"
    assert msg["result"]["root_folders"][0]["path"] == "/tv"
