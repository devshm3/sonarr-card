# Sonarr HACS — Plan 1: Python Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fully-tested Home Assistant custom component for Sonarr that exposes a DataUpdateCoordinator, three summary sensors, custom WebSocket commands for the Lovelace card, and automatable HA services — modelling TV series with seasons/episodes.

**Architecture:** Async `aiohttp` client wraps the Sonarr v3 REST API. A `DataUpdateCoordinator` polls series + quality profiles + root folders + queue every 30s and caches them in memory. WebSocket commands serve the card from cache (filter/sort/search done server-side, series-level status derived from season/episode statistics); HA services handle writes and trigger a coordinator refresh. `async_setup` serves the compiled card JS as a static path and injects it via `add_extra_js_url`. Everything is keyed by `entry_id` so multiple Sonarr instances coexist.

**Tech Stack:** Python 3.12, Home Assistant 2024.x, aiohttp (HA-managed), pytest, pytest-homeassistant-custom-component, aioresponses.

**Reference:** This is a deliberate port of `/home/devin/projects/radarr-hacs`. Where this plan says "mirror the radarr file," open the named file in that repo for the exact structure. The Sonarr-specific logic is shown in full here.

**Sonarr domain notes (read once):**
- Series are identified by **`tvdbId`** (not tmdbId). Base URL is `<host>/api/v3`, auth header `X-Api-Key`.
- A series object carries a `statistics` block: `{seasonCount, episodeCount, episodeFileCount, totalEpisodeCount, sizeOnDisk, percentOfEpisodes}`. `episodeCount` = aired, monitored episodes; `episodeFileCount` = those that have a file. **Missing count = `max(0, episodeCount - episodeFileCount)`.**
- A series has `seasons[]`, each `{seasonNumber, monitored, statistics{...}}`.
- Queue records reference `seriesId` (and `episodeId`).
- Target **Sonarr v4**: the add payload needs no `languageProfileId`.

---

### Task 1: Project Scaffold

**Files:**
- Create: `hacs.json`
- Create: `pytest.ini`
- Create: `requirements_test.txt`
- Create: `conftest.py` (root)
- Create: `custom_components/sonarr_hacs/__init__.py` (placeholder)
- Create: `custom_components/sonarr_hacs/manifest.json`
- Create: `custom_components/sonarr_hacs/const.py`
- Create: `custom_components/sonarr_hacs/www/.gitkeep`
- Create: `tests/__init__.py`
- Create: `tests/conftest.py`

> `.gitignore` already exists in the repo root (created during brainstorming) and already ignores `__pycache__/`, `node_modules/`, `.superpowers/`, etc. Do not recreate it.

- [ ] **Step 1: Create hacs.json**

```json
{
  "name": "Sonarr Card",
  "render_readme": true,
  "homeassistant": "2024.1.0"
}
```

- [ ] **Step 2: Create pytest.ini**

```ini
[pytest]
asyncio_mode = auto
```

- [ ] **Step 3: Create requirements_test.txt**

```
pytest
pytest-asyncio
pytest-homeassistant-custom-component>=0.13.0
aioresponses
```

- [ ] **Step 4: Create root conftest.py**

This makes the repo's `custom_components` visible to HA's integration loader during tests.

```python
"""Root conftest — make custom_components from this repo visible to HA's loader."""
import pathlib
import sys

import custom_components

_project_cc = str(pathlib.Path(__file__).parent / "custom_components")
if _project_cc not in custom_components.__path__:
    custom_components.__path__.append(_project_cc)
```

- [ ] **Step 5: Create manifest.json**

```json
{
  "domain": "sonarr_hacs",
  "name": "Sonarr Card",
  "version": "0.1.0",
  "homeassistant": "2024.1.0",
  "codeowners": [],
  "config_flow": true,
  "documentation": "https://github.com/YOUR_USERNAME/sonarr-card",
  "iot_class": "local_polling",
  "requirements": []
}
```

- [ ] **Step 6: Create const.py**

```python
DOMAIN = "sonarr_hacs"
DEFAULT_POLL_INTERVAL = 30
```

- [ ] **Step 7: Create placeholder __init__.py**

```python
from .const import DOMAIN

__all__ = ["DOMAIN"]
```

- [ ] **Step 8: Create www placeholder and tests/__init__.py**

```bash
mkdir -p custom_components/sonarr_hacs/www
touch custom_components/sonarr_hacs/www/.gitkeep
touch tests/__init__.py
```

- [ ] **Step 9: Create tests/conftest.py with Sonarr fixtures**

```python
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
```

- [ ] **Step 10: Commit**

```bash
git add hacs.json pytest.ini requirements_test.txt conftest.py custom_components/ tests/
git commit -m "chore: Sonarr backend scaffold and test infrastructure"
```

---

### Task 2: Sonarr API Client

**Files:**
- Create: `custom_components/sonarr_hacs/api.py`
- Create: `tests/test_api.py`

- [ ] **Step 1: Write failing tests**

```python
# tests/test_api.py
import pytest
import aiohttp
from aioresponses import aioresponses
from custom_components.sonarr_hacs.api import SonarrApi


@pytest.fixture
async def api():
    session = aiohttp.ClientSession()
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
```

- [ ] **Step 2: Run tests to confirm they fail**

Run: `pytest tests/test_api.py -v`
Expected: `ImportError` — `SonarrApi` does not exist yet.

- [ ] **Step 3: Implement api.py**

```python
# custom_components/sonarr_hacs/api.py
from __future__ import annotations

import aiohttp


class SonarrApi:
    def __init__(self, host: str, api_key: str, session: aiohttp.ClientSession) -> None:
        self._base = host.rstrip("/") + "/api/v3"
        self._headers = {"X-Api-Key": api_key}
        self._session = session

    async def _request(self, method: str, endpoint: str, **kwargs):
        url = f"{self._base}{endpoint}"
        async with self._session.request(
            method, url, headers=self._headers, **kwargs
        ) as resp:
            resp.raise_for_status()
            if resp.status != 204:
                return await resp.json()
            return None

    async def get_series(self) -> list[dict]:
        return await self._request("GET", "/series")

    async def search_series(self, term: str) -> list[dict]:
        return await self._request("GET", "/series/lookup", params={"term": term})

    async def add_series(self, payload: dict) -> dict:
        return await self._request("POST", "/series", json=payload)

    async def delete_series(self, series_id: int, delete_files: bool = False) -> None:
        params = {"deleteFiles": "true"} if delete_files else None
        await self._request("DELETE", f"/series/{series_id}", params=params)

    async def send_command(self, name: str, **kwargs) -> dict:
        return await self._request("POST", "/command", json={"name": name, **kwargs})

    async def get_quality_profiles(self) -> list[dict]:
        return await self._request("GET", "/qualityprofile")

    async def get_root_folders(self) -> list[dict]:
        return await self._request("GET", "/rootfolder")

    async def get_queue(self) -> list[dict]:
        data = await self._request("GET", "/queue", params={"pageSize": 1000})
        return data.get("records", []) if data else []

    async def toggle_series_monitored(self, series_id: int, monitored: bool) -> None:
        series = await self._request("GET", f"/series/{series_id}")
        series["monitored"] = monitored
        await self._request("PUT", f"/series/{series_id}", json=series)

    async def toggle_season_monitored(
        self, series_id: int, season_number: int, monitored: bool
    ) -> None:
        series = await self._request("GET", f"/series/{series_id}")
        for season in series.get("seasons", []):
            if season.get("seasonNumber") == season_number:
                season["monitored"] = monitored
        await self._request("PUT", f"/series/{series_id}", json=series)

    async def trigger_series_search(self, series_id: int) -> None:
        await self.send_command("SeriesSearch", seriesId=series_id)

    async def trigger_season_search(self, series_id: int, season_number: int) -> None:
        await self.send_command("SeasonSearch", seriesId=series_id, seasonNumber=season_number)

    async def test_connection(self) -> bool:
        try:
            await self._request("GET", "/system/status")
            return True
        except aiohttp.ClientError:
            return False
```

- [ ] **Step 4: Run tests to confirm they pass**

Run: `pytest tests/test_api.py -v`
Expected: All 13 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add custom_components/sonarr_hacs/api.py tests/test_api.py
git commit -m "feat: Sonarr v3 API client with series and season operations"
```

---

### Task 3: Config Flow

**Files:**
- Create: `custom_components/sonarr_hacs/config_flow.py`
- Create: `custom_components/sonarr_hacs/strings.json`
- Create: `custom_components/sonarr_hacs/translations/en.json`
- Create: `tests/test_config_flow.py`

- [ ] **Step 1: Write failing tests**

```python
# tests/test_config_flow.py
from unittest.mock import patch
from homeassistant import config_entries
from custom_components.sonarr_hacs.const import DOMAIN


async def test_form_shows_on_init(hass):
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert result["type"] == "form"
    assert result["step_id"] == "user"
    assert "host" in result["data_schema"].schema
    assert "api_key" in result["data_schema"].schema


async def test_successful_config_creates_entry(hass):
    with patch(
        "custom_components.sonarr_hacs.config_flow.SonarrApi.test_connection",
        return_value=True,
    ):
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        result2 = await hass.config_entries.flow.async_configure(
            result["flow_id"],
            {"host": "http://localhost:8989", "api_key": "test-key", "name": "My Sonarr"},
        )
    assert result2["type"] == "create_entry"
    assert result2["data"]["host"] == "http://localhost:8989"
    assert result2["data"]["name"] == "My Sonarr"


async def test_cannot_connect_shows_error(hass):
    with patch(
        "custom_components.sonarr_hacs.config_flow.SonarrApi.test_connection",
        return_value=False,
    ):
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        result2 = await hass.config_entries.flow.async_configure(
            result["flow_id"],
            {"host": "http://bad:8989", "api_key": "bad-key", "name": "Sonarr"},
        )
    assert result2["type"] == "form"
    assert result2["errors"]["base"] == "cannot_connect"
```

- [ ] **Step 2: Run tests to confirm they fail**

Run: `pytest tests/test_config_flow.py -v`
Expected: `NoFlowMatchFound` or `ImportError`.

- [ ] **Step 3: Implement config_flow.py**

```python
# custom_components/sonarr_hacs/config_flow.py
from __future__ import annotations

import voluptuous as vol
from homeassistant import config_entries
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import SonarrApi
from .const import DOMAIN

STEP_USER_SCHEMA = vol.Schema({
    vol.Required("host"): str,
    vol.Required("api_key"): str,
    vol.Required("name", default="Sonarr"): str,
})


class SonarrHacsConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        errors = {}
        if user_input is not None:
            await self.async_set_unique_id(user_input["host"].rstrip("/").lower())
            self._abort_if_unique_id_configured()
            session = async_get_clientsession(self.hass)
            api = SonarrApi(user_input["host"], user_input["api_key"], session)
            try:
                connected = await api.test_connection()
            except Exception:
                connected = False
            if connected:
                return self.async_create_entry(title=user_input["name"], data=user_input)
            errors["base"] = "cannot_connect"

        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(STEP_USER_SCHEMA, user_input or {}),
            errors=errors,
        )
```

- [ ] **Step 4: Create strings.json**

```json
{
  "config": {
    "step": {
      "user": {
        "title": "Connect to Sonarr",
        "data": {
          "host": "Sonarr URL",
          "api_key": "API Key",
          "name": "Display Name"
        }
      }
    },
    "error": {
      "cannot_connect": "Unable to connect. Check the URL and API key."
    }
  }
}
```

- [ ] **Step 5: Create translations/en.json**

```bash
mkdir -p custom_components/sonarr_hacs/translations
cp custom_components/sonarr_hacs/strings.json custom_components/sonarr_hacs/translations/en.json
```

- [ ] **Step 6: Run tests to confirm they pass**

Run: `pytest tests/test_config_flow.py -v`
Expected: All 3 tests PASS.

- [ ] **Step 7: Commit**

```bash
git add custom_components/sonarr_hacs/config_flow.py \
        custom_components/sonarr_hacs/strings.json \
        custom_components/sonarr_hacs/translations/
git commit -m "feat: config flow for Sonarr URL and API key setup"
```

---

### Task 4: Coordinator

**Files:**
- Create: `custom_components/sonarr_hacs/coordinator.py`
- Create: `tests/test_coordinator.py`

- [ ] **Step 1: Write failing tests**

```python
# tests/test_coordinator.py
from unittest.mock import AsyncMock, MagicMock
import pytest
from homeassistant.helpers.update_coordinator import UpdateFailed
from custom_components.sonarr_hacs.coordinator import SonarrCoordinator
from tests.conftest import MOCK_SERIES, MOCK_QUALITY_PROFILE, MOCK_ROOT_FOLDER


def make_api(series=None, profiles=None, folders=None, queue=None):
    api = MagicMock()
    api.get_series = AsyncMock(return_value=series if series is not None else [MOCK_SERIES])
    api.get_quality_profiles = AsyncMock(return_value=profiles if profiles is not None else [MOCK_QUALITY_PROFILE])
    api.get_root_folders = AsyncMock(return_value=folders if folders is not None else [MOCK_ROOT_FOLDER])
    api.get_queue = AsyncMock(return_value=queue if queue is not None else [])
    return api


async def test_coordinator_fetches_all_data(hass):
    api = make_api()
    coordinator = SonarrCoordinator(hass, api, poll_interval=30)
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
    coordinator = SonarrCoordinator(hass, api, poll_interval=30)
    with pytest.raises(UpdateFailed):
        await coordinator.async_config_entry_first_refresh()
```

- [ ] **Step 2: Run tests to confirm they fail**

Run: `pytest tests/test_coordinator.py -v`
Expected: `ImportError` — `SonarrCoordinator` does not exist yet.

- [ ] **Step 3: Implement coordinator.py**

```python
# custom_components/sonarr_hacs/coordinator.py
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
```

- [ ] **Step 4: Run tests to confirm they pass**

Run: `pytest tests/test_coordinator.py -v`
Expected: Both tests PASS.

- [ ] **Step 5: Commit**

```bash
git add custom_components/sonarr_hacs/coordinator.py tests/test_coordinator.py
git commit -m "feat: DataUpdateCoordinator with parallel Sonarr data fetch"
```

---

### Task 5: Integration Entry Point

**Files:**
- Modify: `custom_components/sonarr_hacs/__init__.py`
- Create: `custom_components/sonarr_hacs/websocket_api.py` (stub)
- Create: `custom_components/sonarr_hacs/services.py` (stub)
- Create: `tests/test_init.py`

- [ ] **Step 1: Create stub websocket_api.py and services.py**

```python
# custom_components/sonarr_hacs/websocket_api.py
from homeassistant.core import HomeAssistant


def async_register_commands(hass: HomeAssistant) -> None:
    pass
```

```python
# custom_components/sonarr_hacs/services.py
from homeassistant.core import HomeAssistant


def async_register_services(hass: HomeAssistant) -> None:
    pass
```

- [ ] **Step 2: Write failing tests**

```python
# tests/test_init.py
from unittest.mock import AsyncMock, MagicMock, patch
import pytest
from custom_components.sonarr_hacs.const import DOMAIN
from tests.conftest import MOCK_SERIES, MOCK_QUALITY_PROFILE, MOCK_ROOT_FOLDER

COORDINATOR_DATA = {
    "series": [MOCK_SERIES],
    "quality_profiles": [MOCK_QUALITY_PROFILE],
    "root_folders": [MOCK_ROOT_FOLDER],
    "queue": [],
}


@pytest.fixture
def mock_coordinator():
    coord = MagicMock()
    coord.async_config_entry_first_refresh = AsyncMock()
    coord.data = COORDINATOR_DATA
    return coord


async def test_setup_entry_stores_coordinator(hass, mock_entry, mock_coordinator):
    mock_entry.add_to_hass(hass)
    with patch("custom_components.sonarr_hacs.SonarrApi"), \
         patch("custom_components.sonarr_hacs.SonarrCoordinator", return_value=mock_coordinator), \
         patch("custom_components.sonarr_hacs.async_get_clientsession"):
        result = await hass.config_entries.async_setup(mock_entry.entry_id)

    assert result is True
    assert hass.data[DOMAIN][mock_entry.entry_id] is mock_coordinator


async def test_unload_entry_removes_coordinator(hass, mock_entry, mock_coordinator):
    mock_entry.add_to_hass(hass)
    with patch("custom_components.sonarr_hacs.SonarrApi"), \
         patch("custom_components.sonarr_hacs.SonarrCoordinator", return_value=mock_coordinator), \
         patch("custom_components.sonarr_hacs.async_get_clientsession"):
        await hass.config_entries.async_setup(mock_entry.entry_id)

    await hass.config_entries.async_unload(mock_entry.entry_id)
    assert mock_entry.entry_id not in hass.data.get(DOMAIN, {})
```

- [ ] **Step 3: Run tests to confirm they fail**

Run: `pytest tests/test_init.py -v`
Expected: Both tests FAIL — `__init__.py` is still a placeholder.

- [ ] **Step 4: Implement __init__.py**

```python
# custom_components/sonarr_hacs/__init__.py
from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import SonarrApi
from .const import DEFAULT_POLL_INTERVAL, DOMAIN
from .coordinator import SonarrCoordinator
from . import services, websocket_api

_LOGGER = logging.getLogger(__name__)
_CARD_VERSION = "1"
_CARD_URL = f"/{DOMAIN}/sonarr-hacs-card.js?v={_CARD_VERSION}"

PLATFORMS = ["sensor"]


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    hass.data.setdefault(DOMAIN, {})
    await hass.http.async_register_static_paths(
        [StaticPathConfig(f"/{DOMAIN}", str(Path(__file__).parent / "www"), cache_headers=True)]
    )
    add_extra_js_url(hass, _CARD_URL)
    websocket_api.async_register_commands(hass)
    services.async_register_services(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    session = async_get_clientsession(hass)
    api = SonarrApi(entry.data["host"], entry.data["api_key"], session)
    coordinator = SonarrCoordinator(hass, api, DEFAULT_POLL_INTERVAL)
    await coordinator.async_config_entry_first_refresh()
    hass.data[DOMAIN][entry.entry_id] = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    unload_ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unload_ok:
        hass.data[DOMAIN].pop(entry.entry_id)
    return unload_ok
```

- [ ] **Step 5: Run tests to confirm they pass**

Run: `pytest tests/test_init.py -v`
Expected: Both tests PASS.

> If a test errors on `async_register_static_paths` not existing in the installed HA test version, mirror exactly what `/home/devin/projects/radarr-hacs/custom_components/radarr_hacs/__init__.py` does — it is the known-good reference for this HA version.

- [ ] **Step 6: Commit**

```bash
git add custom_components/sonarr_hacs/__init__.py \
        custom_components/sonarr_hacs/websocket_api.py \
        custom_components/sonarr_hacs/services.py \
        tests/test_init.py
git commit -m "feat: integration entry point with coordinator and card JS injection"
```

---

### Task 6: WebSocket API

**Files:**
- Modify: `custom_components/sonarr_hacs/websocket_api.py`
- Create: `tests/test_websocket_api.py`

This is the core Sonarr-specific read logic: each series is annotated with queue state and derived missing/complete status, and the five filters are derived from season/episode statistics.

- [ ] **Step 1: Write failing tests**

```python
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
```

- [ ] **Step 2: Run tests to confirm they fail**

Run: `pytest tests/test_websocket_api.py -v`
Expected: All tests FAIL — stub registers nothing.

- [ ] **Step 3: Implement websocket_api.py**

```python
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
        item = {**s, "inQueue": sid in queue_series_ids, "missingCount": missing}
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
        series_list = [s for s in series_list if s.get("monitored") and s["missingCount"] == 0]
    elif filter_val == "missing":
        series_list = [s for s in series_list if s.get("monitored") and s["missingCount"] > 0]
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
        series_list.sort(key=lambda s: s["missingCount"] == 0, reverse=True)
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
```

- [ ] **Step 4: Run tests to confirm they pass**

Run: `pytest tests/test_websocket_api.py -v`
Expected: All 10 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add custom_components/sonarr_hacs/websocket_api.py tests/test_websocket_api.py
git commit -m "feat: WebSocket commands with series-level filter derivation"
```

---

### Task 7: HA Services

**Files:**
- Modify: `custom_components/sonarr_hacs/services.py`
- Create: `custom_components/sonarr_hacs/services.yaml`
- Create: `tests/test_services.py`

- [ ] **Step 1: Write failing tests**

```python
# tests/test_services.py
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
```

- [ ] **Step 2: Run tests to confirm they fail**

Run: `pytest tests/test_services.py -v`
Expected: All tests FAIL — stub registers no services.

- [ ] **Step 3: Implement services.py**

```python
# custom_components/sonarr_hacs/services.py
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
        await coordinator.async_request_refresh()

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
```

- [ ] **Step 4: Create services.yaml**

```yaml
add_series:
  name: Add Series
  description: Add a TV series to Sonarr.
  fields:
    entry_id:
      name: Entry ID
      description: The config entry ID of the Sonarr instance.
      required: true
      selector:
        text:
    tvdb_id:
      name: TVDB ID
      description: The TVDB ID of the series to add.
      required: true
      selector:
        number:
          min: 1
          mode: box
    title:
      name: Title
      description: Series title (required by Sonarr).
      required: true
      selector:
        text:
    quality_profile_id:
      name: Quality Profile ID
      description: ID of the quality profile to use.
      required: true
      selector:
        number:
          min: 1
          mode: box
    root_folder:
      name: Root Folder
      description: Root folder path where Sonarr will place the series.
      required: true
      selector:
        text:
    monitor:
      name: Monitor
      description: Which episodes to monitor on add.
      required: false
      default: all
      selector:
        select:
          options:
            - all
            - future
            - missing
            - existing
            - firstSeason
            - latestSeason
            - none
    monitored:
      name: Monitored
      description: Whether Sonarr should monitor this series.
      required: false
      default: true
      selector:
        boolean:

delete_series:
  name: Delete Series
  description: Remove a series from Sonarr.
  fields:
    entry_id:
      name: Entry ID
      description: The config entry ID of the Sonarr instance.
      required: true
      selector:
        text:
    series_id:
      name: Series ID
      description: The Sonarr internal series ID.
      required: true
      selector:
        number:
          min: 1
          mode: box
    delete_files:
      name: Delete Files
      description: Also delete the series files from disk.
      required: false
      default: false
      selector:
        boolean:

refresh_library:
  name: Refresh Library
  description: Trigger an immediate library refresh from Sonarr.
  fields:
    entry_id:
      name: Entry ID
      description: The config entry ID of the Sonarr instance.
      required: true
      selector:
        text:

toggle_monitored:
  name: Toggle Monitored
  description: Set the monitored state on a series, or a single season if season_number is given.
  fields:
    entry_id:
      name: Entry ID
      description: The config entry ID of the Sonarr instance.
      required: true
      selector:
        text:
    series_id:
      name: Series ID
      description: The Sonarr internal series ID.
      required: true
      selector:
        number:
          min: 1
          mode: box
    monitored:
      name: Monitored
      description: Desired monitored state.
      required: true
      selector:
        boolean:
    season_number:
      name: Season Number
      description: If set, toggle this season instead of the whole series.
      required: false
      selector:
        number:
          min: 0
          mode: box

trigger_search:
  name: Trigger Search
  description: Trigger Sonarr to search for a series, or a single season if season_number is given.
  fields:
    entry_id:
      name: Entry ID
      description: The config entry ID of the Sonarr instance.
      required: true
      selector:
        text:
    series_id:
      name: Series ID
      description: The Sonarr internal series ID.
      required: true
      selector:
        number:
          min: 1
          mode: box
    season_number:
      name: Season Number
      description: If set, search this season instead of the whole series.
      required: false
      selector:
        number:
          min: 0
          mode: box
```

- [ ] **Step 5: Run tests to confirm they pass**

Run: `pytest tests/test_services.py -v`
Expected: All 7 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add custom_components/sonarr_hacs/services.py custom_components/sonarr_hacs/services.yaml tests/test_services.py
git commit -m "feat: HA services for add/delete/refresh/toggle/search with season granularity"
```

---

### Task 8: Summary Sensors

**Files:**
- Create: `custom_components/sonarr_hacs/sensor.py`
- Create: `tests/test_sensor.py`

- [ ] **Step 1: Write failing tests**

```python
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
```

- [ ] **Step 2: Run tests to confirm they fail**

Run: `pytest tests/test_sensor.py -v`
Expected: `ImportError` — sensor classes don't exist yet.

- [ ] **Step 3: Implement sensor.py**

```python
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
```

- [ ] **Step 4: Run tests to confirm they pass**

Run: `pytest tests/test_sensor.py -v`
Expected: All 3 tests PASS.

- [ ] **Step 5: Run the full backend suite**

Run: `pytest tests/ -v`
Expected: All tests across all files PASS. Zero failures.

- [ ] **Step 6: Commit**

```bash
git add custom_components/sonarr_hacs/sensor.py tests/test_sensor.py
git commit -m "feat: summary sensors for total series, missing episodes, downloading"
```

---

## Self-Review

### Spec coverage

| Spec requirement | Covered by |
|---|---|
| Sonarr v3 API client, tvdbId, `/api/v3` | Task 2 |
| Series lookup (live, not cached) | Task 2 `search_series`, Task 6 |
| Add payload (v4, no language profile, seriesType/seasonFolder/addOptions.monitor) | Task 7 `handle_add_series` |
| Season-level monitor toggle + search | Task 2, Task 7 |
| Coordinator polls series/profiles/folders/queue every 30s | Task 4 |
| WS get_series with filter/sort/search over cache | Task 6 |
| Filter derivation (available/missing/downloading/unmonitored) from statistics | Task 6 |
| WS search_series marks inLibrary by tvdbId | Task 6 |
| WS get_config returns profiles + root folders | Task 6 |
| Services: add/delete/refresh/toggle/search with optional season_number | Task 7 |
| Sensors: total_series, missing_episodes, downloading | Task 8 |
| Static path + add_extra_js_url with cache-buster | Task 5 |
| Config flow with connection test, unique_id per host | Task 3 |

### Placeholder scan
No TBDs. The only `YOUR_USERNAME` token is in `manifest.json` documentation URL (Task 1, Step 5) — replace before HACS publication; it does not affect functionality or tests.

### Type / name consistency
- `SonarrApi` methods (`get_series`, `search_series`, `add_series`, `delete_series`, `get_queue`, `toggle_series_monitored`, `toggle_season_monitored`, `trigger_series_search`, `trigger_season_search`, `test_connection`) defined in Task 2 — consumed unchanged in Tasks 3, 4, 6, 7. ✓
- Coordinator cache keys (`series`, `quality_profiles`, `root_folders`, `queue`) defined Task 4 — read identically in Tasks 6, 8. ✓
- `_missing_count` (Task 6) and `_missing` (Task 8) use the same `episodeCount - episodeFileCount` formula. ✓
- Sensor unique_ids (`_total_series`, `_missing_episodes`, `_downloading`) match their tests. ✓
- WS annotations `inQueue` / `missingCount` produced in Task 6 are the fields the frontend plan consumes. ✓
```
