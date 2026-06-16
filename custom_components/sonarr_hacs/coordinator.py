from __future__ import annotations

import asyncio
import logging
from datetime import timedelta

from homeassistant.core import HomeAssistant
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import SonarrApi

_LOGGER = logging.getLogger(__name__)


class SonarrCoordinator(DataUpdateCoordinator):
    def __init__(self, hass: HomeAssistant, api: SonarrApi, poll_interval: int) -> None:
        super().__init__(
            hass,
            _LOGGER,
            name="Sonarr",
            update_interval=timedelta(seconds=poll_interval),
        )
        self.api = api

    async def _async_update_data(self) -> dict:
        try:
            series, quality_profiles, root_folders, queue = await asyncio.gather(
                self.api.get_series(),
                self.api.get_quality_profiles(),
                self.api.get_root_folders(),
                self.api.get_queue(),
            )
            return {
                "series": series,
                "quality_profiles": quality_profiles,
                "root_folders": root_folders,
                "queue": queue,
            }
        except Exception as err:
            raise UpdateFailed(f"Error communicating with Sonarr: {err}") from err
