import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry
from custom_components.sonarr_hacs.const import DOMAIN

pytest_plugins = "pytest_homeassistant_custom_component"

MOCK_SERIES = {
    "id": 1,
    "title": "Severance",
    "year": 2022,
    "tvdbId": 371980,
    "status": "continuing",
    "network": "Apple TV+",
    "overview": "Mark leads a team whose memories are surgically divided.",
    "monitored": True,
    "added": "2022-02-18T00:00:00Z",
    "qualityProfileId": 1,
    "images": [{"coverType": "poster", "remoteUrl": "http://img/poster.jpg"}],
    "seasons": [
        {
            "seasonNumber": 1,
            "monitored": True,
            "statistics": {
                "episodeCount": 9, "episodeFileCount": 9,
                "totalEpisodeCount": 9, "sizeOnDisk": 30_000_000_000,
                "percentOfEpisodes": 100.0,
            },
        },
        {
            "seasonNumber": 2,
            "monitored": True,
            "statistics": {
                "episodeCount": 10, "episodeFileCount": 8,
                "totalEpisodeCount": 10, "sizeOnDisk": 25_000_000_000,
                "percentOfEpisodes": 80.0,
            },
        },
    ],
    "statistics": {
        "seasonCount": 2, "episodeCount": 19, "episodeFileCount": 17,
        "totalEpisodeCount": 19, "sizeOnDisk": 55_000_000_000,
        "percentOfEpisodes": 89.5,
    },
}
MOCK_QUALITY_PROFILE = {"id": 1, "name": "HD-1080p"}
MOCK_ROOT_FOLDER = {"id": 1, "path": "/tv", "freeSpace": 500_000_000_000}


@pytest.fixture
def mock_entry():
    return MockConfigEntry(
        domain=DOMAIN,
        data={
            "host": "http://localhost:8989",
            "api_key": "test-api-key",
            "name": "My Sonarr",
        },
        entry_id="test_entry_id",
    )
