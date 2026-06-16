from unittest.mock import AsyncMock, MagicMock
import pytest
from homeassistant.config_entries import ConfigEntryState
from homeassistant.helpers.update_coordinator import UpdateFailed
from pytest_homeassistant_custom_component.common import MockConfigEntry
from custom_components.sonarr_hacs.coordinator import SonarrCoordinator
from tests.conftest import MOCK_SERIES, MOCK_QUALITY_PROFILE, MOCK_ROOT_FOLDER


def make_api(series=None, profiles=None, folders=None, queue=None):
    api = MagicMock()
    api.get_series = AsyncMock(return_value=series if series is not None else [MOCK_SERIES])
    api.get_quality_profiles = AsyncMock(return_value=profiles if profiles is not None else [MOCK_QUALITY_PROFILE])
    api.get_root_folders = AsyncMock(return_value=folders if folders is not None else [MOCK_ROOT_FOLDER])
    api.get_queue = AsyncMock(return_value=queue if queue is not None else [])
    return api


def make_coordinator(hass, api, poll_interval=30):
    """Create a coordinator with a config entry set to SETUP_IN_PROGRESS."""
    coordinator = SonarrCoordinator(hass, api, poll_interval=poll_interval)
    entry = MockConfigEntry(state=ConfigEntryState.SETUP_IN_PROGRESS)
    coordinator.config_entry = entry
    return coordinator


async def test_coordinator_fetches_all_data(hass):
    api = make_api()
    coordinator = make_coordinator(hass, api)
    await coordinator.async_config_entry_first_refresh()

    assert coordinator.data["series"] == [MOCK_SERIES]
    assert coordinator.data["quality_profiles"] == [MOCK_QUALITY_PROFILE]
    assert coordinator.data["root_folders"] == [MOCK_ROOT_FOLDER]
    assert coordinator.data["queue"] == []
    api.get_series.assert_awaited_once()
    api.get_queue.assert_awaited_once()


async def test_coordinator_raises_update_failed_on_error(hass):
    api = make_api()
    api.get_series = AsyncMock(side_effect=Exception("connection refused"))
    coordinator = make_coordinator(hass, api)

    # async_config_entry_first_refresh converts UpdateFailed → ConfigEntryNotReady.
    # Use async_refresh to verify _async_update_data raises UpdateFailed directly.
    await coordinator.async_refresh()
    assert isinstance(coordinator.last_exception, UpdateFailed)
    assert not coordinator.last_update_success
