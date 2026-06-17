from unittest.mock import AsyncMock, MagicMock
import pytest
from custom_components.sonarr_hacs.const import DOMAIN
from custom_components.sonarr_hacs import services
from tests.conftest import MOCK_SERIES


@pytest.fixture
def coordinator_with_api(hass):
    api = MagicMock()
    api.add_series = AsyncMock(return_value={**MOCK_SERIES, "id": 99})
    api.delete_series = AsyncMock(return_value=None)
    api.toggle_series_monitored = AsyncMock(return_value=None)
    api.toggle_season_monitored = AsyncMock(return_value=None)
    api.trigger_series_search = AsyncMock(return_value=None)
    api.trigger_season_search = AsyncMock(return_value=None)
    coordinator = MagicMock()
    coordinator.api = api
    coordinator.async_request_refresh = AsyncMock()
    coordinator.async_refresh = AsyncMock()
    hass.data.setdefault(DOMAIN, {})
    hass.data[DOMAIN]["test_entry_id"] = coordinator
    services.async_register_services(hass)
    return coordinator


async def test_add_series_builds_payload(hass, coordinator_with_api):
    coordinator = coordinator_with_api
    await hass.services.async_call(
        DOMAIN, "add_series",
        {
            "entry_id": "test_entry_id", "tvdb_id": 371980, "title": "Severance",
            "quality_profile_id": 1, "root_folder": "/tv", "monitor": "all", "monitored": True,
        },
        blocking=True,
    )
    coordinator.api.add_series.assert_awaited_once_with({
        "tvdbId": 371980,
        "title": "Severance",
        "qualityProfileId": 1,
        "rootFolderPath": "/tv",
        "monitored": True,
        "seasonFolder": True,
        "seriesType": "standard",
        "addOptions": {"monitor": "all", "searchForMissingEpisodes": True},
    })
    coordinator.async_request_refresh.assert_awaited_once()


async def test_delete_series_calls_api(hass, coordinator_with_api):
    coordinator = coordinator_with_api
    await hass.services.async_call(
        DOMAIN, "delete_series",
        {"entry_id": "test_entry_id", "series_id": 1, "delete_files": True},
        blocking=True,
    )
    coordinator.api.delete_series.assert_awaited_once_with(1, delete_files=True)
    coordinator.async_request_refresh.assert_awaited_once()


async def test_refresh_library_triggers_coordinator(hass, coordinator_with_api):
    coordinator = coordinator_with_api
    await hass.services.async_call(
        DOMAIN, "refresh_library", {"entry_id": "test_entry_id"}, blocking=True
    )
    coordinator.async_request_refresh.assert_awaited_once()


async def test_toggle_monitored_series_level(hass, coordinator_with_api):
    coordinator = coordinator_with_api
    await hass.services.async_call(
        DOMAIN, "toggle_monitored",
        {"entry_id": "test_entry_id", "series_id": 1, "monitored": False},
        blocking=True,
    )
    coordinator.api.toggle_series_monitored.assert_awaited_once_with(1, False)
    coordinator.api.toggle_season_monitored.assert_not_awaited()
    # toggle refreshes synchronously so the card re-reads fresh state
    coordinator.async_refresh.assert_awaited_once()


async def test_toggle_monitored_season_level(hass, coordinator_with_api):
    coordinator = coordinator_with_api
    await hass.services.async_call(
        DOMAIN, "toggle_monitored",
        {"entry_id": "test_entry_id", "series_id": 1, "monitored": True, "season_number": 2},
        blocking=True,
    )
    coordinator.api.toggle_season_monitored.assert_awaited_once_with(1, 2, True)
    coordinator.api.toggle_series_monitored.assert_not_awaited()


async def test_trigger_search_series_level(hass, coordinator_with_api):
    coordinator = coordinator_with_api
    await hass.services.async_call(
        DOMAIN, "trigger_search",
        {"entry_id": "test_entry_id", "series_id": 1},
        blocking=True,
    )
    coordinator.api.trigger_series_search.assert_awaited_once_with(1)


async def test_trigger_search_season_level(hass, coordinator_with_api):
    coordinator = coordinator_with_api
    await hass.services.async_call(
        DOMAIN, "trigger_search",
        {"entry_id": "test_entry_id", "series_id": 1, "season_number": 2},
        blocking=True,
    )
    coordinator.api.trigger_season_search.assert_awaited_once_with(1, 2)
