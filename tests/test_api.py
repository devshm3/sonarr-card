# tests/test_api.py
import pytest
import aiohttp
from aioresponses import aioresponses
from custom_components.sonarr_hacs.api import SonarrApi


@pytest.fixture
async def api():
    # Use the ThreadedResolver instead of the default aiodns/pycares resolver.
    # In this environment the pycares resolver spawns a lingering background
    # thread that Home Assistant's autouse ``verify_cleanup`` fixture flags as a
    # leaked thread at teardown. This only affects session construction, not any
    # request behaviour or assertion below.
    connector = aiohttp.TCPConnector(resolver=aiohttp.resolver.ThreadedResolver())
    session = aiohttp.ClientSession(connector=connector)
    client = SonarrApi("http://localhost:8989", "test-key", session)
    yield client
    await session.close()


async def test_get_series_returns_list(api):
    with aioresponses() as m:
        m.get("http://localhost:8989/api/v3/series", payload=[{"id": 1, "title": "Severance"}])
        result = await api.get_series()
    assert result == [{"id": 1, "title": "Severance"}]


async def test_get_series_raises_on_auth_error(api):
    with aioresponses() as m:
        m.get("http://localhost:8989/api/v3/series", status=401)
        with pytest.raises(aiohttp.ClientResponseError):
            await api.get_series()


async def test_search_series(api):
    with aioresponses() as m:
        m.get(
            "http://localhost:8989/api/v3/series/lookup?term=severance",
            payload=[{"tvdbId": 371980, "title": "Severance"}],
        )
        result = await api.search_series("severance")
    assert result[0]["tvdbId"] == 371980


async def test_add_series(api):
    payload = {"tvdbId": 371980, "qualityProfileId": 1, "rootFolderPath": "/tv"}
    with aioresponses() as m:
        m.post("http://localhost:8989/api/v3/series", payload={"id": 1, **payload})
        result = await api.add_series(payload)
    assert result["id"] == 1


async def test_delete_series_passes_delete_files(api):
    with aioresponses() as m:
        m.delete("http://localhost:8989/api/v3/series/1?deleteFiles=true", status=200, payload={})
        await api.delete_series(1, delete_files=True)


async def test_delete_series_ignores_404(api):
    # Series already gone from Sonarr returns 404 — deletion is idempotent and
    # must not raise, so the card can treat it as a successful removal.
    with aioresponses() as m:
        m.delete("http://localhost:8989/api/v3/series/914", status=404)
        await api.delete_series(914)


async def test_delete_series_handles_non_json_200(api):
    # Sonarr's DELETE returns 200 with an empty, non-JSON body. _request must
    # not choke trying to decode it as JSON.
    with aioresponses() as m:
        m.delete(
            "http://localhost:8989/api/v3/series/916",
            status=200,
            body="",
            content_type="text/plain",
        )
        await api.delete_series(916)


async def test_delete_series_raises_on_server_error(api):
    # Non-404 errors must still surface so genuine failures aren't swallowed.
    with aioresponses() as m:
        m.delete("http://localhost:8989/api/v3/series/1", status=500)
        with pytest.raises(aiohttp.ClientResponseError):
            await api.delete_series(1)


async def test_get_queue_unwraps_records(api):
    with aioresponses() as m:
        m.get(
            "http://localhost:8989/api/v3/queue?pageSize=1000",
            payload={"records": [{"seriesId": 1, "episodeId": 5}]},
        )
        result = await api.get_queue()
    assert result == [{"seriesId": 1, "episodeId": 5}]


async def test_toggle_series_monitored_round_trips(api):
    with aioresponses() as m:
        m.get(
            "http://localhost:8989/api/v3/series/1",
            payload={"id": 1, "monitored": True, "seasons": []},
        )
        m.put("http://localhost:8989/api/v3/series/1", status=202, payload={})
        await api.toggle_series_monitored(1, False)
        request = next(iter(m.requests.values()))
    # The PUT body should carry monitored=False
    put_call = m.requests[("PUT", __import__("yarl").URL("http://localhost:8989/api/v3/series/1"))][0]
    assert put_call.kwargs["json"]["monitored"] is False


async def test_toggle_season_monitored_updates_matching_season(api):
    series = {
        "id": 1, "monitored": True,
        "seasons": [
            {"seasonNumber": 1, "monitored": True},
            {"seasonNumber": 2, "monitored": True},
        ],
    }
    with aioresponses() as m:
        m.get("http://localhost:8989/api/v3/series/1", payload=series)
        m.put("http://localhost:8989/api/v3/series/1", status=202, payload={})
        await api.toggle_season_monitored(1, 2, False)
        put_call = m.requests[("PUT", __import__("yarl").URL("http://localhost:8989/api/v3/series/1"))][0]
    seasons = put_call.kwargs["json"]["seasons"]
    assert seasons[0]["monitored"] is True
    assert seasons[1]["monitored"] is False


async def test_trigger_series_search_sends_command(api):
    with aioresponses() as m:
        m.post("http://localhost:8989/api/v3/command", payload={"id": 10})
        await api.trigger_series_search(1)
        post_call = m.requests[("POST", __import__("yarl").URL("http://localhost:8989/api/v3/command"))][0]
    assert post_call.kwargs["json"] == {"name": "SeriesSearch", "seriesId": 1}


async def test_trigger_season_search_sends_command(api):
    with aioresponses() as m:
        m.post("http://localhost:8989/api/v3/command", payload={"id": 11})
        await api.trigger_season_search(1, 2)
        post_call = m.requests[("POST", __import__("yarl").URL("http://localhost:8989/api/v3/command"))][0]
    assert post_call.kwargs["json"] == {"name": "SeasonSearch", "seriesId": 1, "seasonNumber": 2}


async def test_test_connection_true_on_success(api):
    with aioresponses() as m:
        m.get("http://localhost:8989/api/v3/system/status", payload={"version": "4.0.0"})
        assert await api.test_connection() is True


async def test_test_connection_false_on_error(api):
    with aioresponses() as m:
        m.get("http://localhost:8989/api/v3/system/status", status=401)
        assert await api.test_connection() is False
