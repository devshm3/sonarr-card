# custom_components/sonarr_hacs/sensor.py
from __future__ import annotations

from homeassistant.components.sensor import SensorEntity, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN
from .coordinator import SonarrCoordinator


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    coordinator: SonarrCoordinator = hass.data[DOMAIN][entry.entry_id]
    name = entry.data["name"]
    async_add_entities([
        SonarrTotalSeriesSensor(coordinator, entry.entry_id, name),
        SonarrMissingEpisodesSensor(coordinator, entry.entry_id, name),
        SonarrDownloadingSensor(coordinator, entry.entry_id, name),
    ])


def _missing(series: dict) -> int:
    stats = series.get("statistics", {})
    return max(0, stats.get("episodeCount", 0) - stats.get("episodeFileCount", 0))


class SonarrTotalSeriesSensor(CoordinatorEntity, SensorEntity):
    _attr_icon = "mdi:television-classic"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: SonarrCoordinator, entry_id: str, display_name: str) -> None:
        super().__init__(coordinator)
        self._attr_name = f"{display_name} Total Series"
        self._attr_unique_id = f"{entry_id}_total_series"

    @property
    def native_value(self) -> int | None:
        if not self.coordinator.data:
            return None
        return len(self.coordinator.data["series"])


class SonarrMissingEpisodesSensor(CoordinatorEntity, SensorEntity):
    _attr_icon = "mdi:television-off"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: SonarrCoordinator, entry_id: str, display_name: str) -> None:
        super().__init__(coordinator)
        self._attr_name = f"{display_name} Missing Episodes"
        self._attr_unique_id = f"{entry_id}_missing_episodes"

    @property
    def native_value(self) -> int | None:
        if not self.coordinator.data:
            return None
        return sum(
            _missing(s)
            for s in self.coordinator.data["series"]
            if s.get("monitored")
        )


class SonarrDownloadingSensor(CoordinatorEntity, SensorEntity):
    _attr_icon = "mdi:download"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: SonarrCoordinator, entry_id: str, display_name: str) -> None:
        super().__init__(coordinator)
        self._attr_name = f"{display_name} Downloading"
        self._attr_unique_id = f"{entry_id}_downloading"

    @property
    def native_value(self) -> int | None:
        if not self.coordinator.data:
            return None
        return len(self.coordinator.data.get("queue", []))
