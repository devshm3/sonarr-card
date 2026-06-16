# tests/test_sensor.py
from unittest.mock import MagicMock
from custom_components.sonarr_hacs.sensor import (
    SonarrTotalSeriesSensor,
    SonarrMissingEpisodesSensor,
    SonarrDownloadingSensor,
)
from tests.conftest import MOCK_SERIES, MOCK_QUALITY_PROFILE, MOCK_ROOT_FOLDER


def make_coordinator(series, queue=None):
    coordinator = MagicMock()
    coordinator.data = {
        "series": series,
        "quality_profiles": [MOCK_QUALITY_PROFILE],
        "root_folders": [MOCK_ROOT_FOLDER],
        "queue": queue if queue is not None else [],
    }
    return coordinator


def _series(id, monitored, episode_count, file_count, tvdb):
    s = {**MOCK_SERIES, "id": id, "tvdbId": tvdb, "monitored": monitored}
    s["statistics"] = {**MOCK_SERIES["statistics"], "episodeCount": episode_count, "episodeFileCount": file_count}
    return s


def test_total_sensor_counts_series():
    coordinator = make_coordinator([_series(1, True, 10, 10, 11), _series(2, True, 10, 5, 22)])
    s = SonarrTotalSeriesSensor(coordinator, "entry1", "My Sonarr")
    assert s.native_value == 2
    assert s.unique_id == "entry1_total_series"
    assert s.name == "My Sonarr Total Series"


def test_missing_episodes_sums_monitored_gaps():
    series = [
        _series(1, True, 10, 10, 11),   # 0 missing
        _series(2, True, 10, 6, 22),    # 4 missing
        _series(3, False, 10, 0, 33),   # unmonitored — excluded
    ]
    coordinator = make_coordinator(series)
    s = SonarrMissingEpisodesSensor(coordinator, "entry1", "My Sonarr")
    assert s.native_value == 4
    assert s.unique_id == "entry1_missing_episodes"


def test_downloading_sensor_counts_queue_records():
    coordinator = make_coordinator(
        [_series(1, True, 10, 5, 11)],
        queue=[{"seriesId": 1, "episodeId": 1}, {"seriesId": 1, "episodeId": 2}],
    )
    s = SonarrDownloadingSensor(coordinator, "entry1", "My Sonarr")
    assert s.native_value == 2
    assert s.unique_id == "entry1_downloading"
