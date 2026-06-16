# Sonarr HACS Integration — Design Spec

**Date:** 2026-06-15
**Status:** Approved

---

## Overview

A Home Assistant HACS integration for **Sonarr** that exposes full TV-library management through a single, visually polished Lovelace card. Users browse their series library, search for new shows, add them, and manage seasons — all without leaving the HA dashboard. Intended for HACS community publication.

This is a deliberate port of the sibling project `radarr-hacs` (Radarr/movies). **The card must stay nearly identical in look and feel** so users running both keep a streamlined, consistent dashboard. The *only* intended divergence is the domain model: Radarr's flat "one movie = one file" becomes Sonarr's nested **series → seasons → episodes**, plus the two UX decisions that follow from it (below). When a detail is not specified here, mirror `radarr-hacs` exactly.

**Goals:**
- Full Lovelace card: browse series library, search, add shows, manage season monitoring.
- One card instance per Sonarr instance (multiple Sonarr setups supported).
- Visually identical to the Radarr card: same header, poster grid, filter chips, inline detail panel, full-screen dialog, glassmorphism styling via HA CSS variables.
- Clean HACS-publishable structure.

**Non-goals (v1):**
- Per-episode drill-down UI (series + season granularity only; episode-level control is a future additive feature).
- Anime / daily series types (default `seriesType: "standard"`).
- Sonarr v3 language profiles (target Sonarr v4).

---

## Approved decisions

1. **Season format = expandable season rows** (option B). The detail panel lists each season with its own monitor toggle, progress count, and search button. No episode drill-down in v1.
2. **Add form includes a "monitor scope" dropdown** mapping to Sonarr's `addOptions.monitor`. Silently defaulting it risks dumping a multi-season backlog into the download client, so it is exposed.
3. **Target Sonarr v4 only** — no `languageProfileId` in the add payload.
4. **`show_file_info` repurposed** to mean series size-on-disk + episode counts (the closest series-level analog to a movie's file info). Option name kept for dashboard compatibility.
5. **`seriesType` defaults to `"standard"`**, `seasonFolder: true`.

---

## Architecture

Identical structure and data-flow contract to `radarr-hacs`. The repo ships a Python custom component **and** a compiled Lit card together.

```
sonarr-card/
├── hacs.json
├── custom_components/sonarr_hacs/
│   ├── __init__.py          # Setup: static path, inject card JS (?v=N), WS commands, services
│   ├── manifest.json        # domain "sonarr_hacs", config_flow: true, iot_class local_polling
│   ├── config_flow.py       # UI wizard: host + api_key + display name; verifies via /system/status
│   ├── const.py             # DOMAIN, DEFAULT_POLL_INTERVAL
│   ├── api.py               # Async aiohttp Sonarr v3 API client
│   ├── coordinator.py       # DataUpdateCoordinator — polls Sonarr every 30s, caches data
│   ├── websocket_api.py     # Custom WS commands the card reads from (serve cache)
│   ├── services.py          # Automatable HA services (write actions)
│   ├── sensor.py            # 3 summary sensors per config entry
│   ├── services.yaml
│   ├── strings.json + translations/en.json
│   └── www/                 # Compiled card JS committed here
├── src/                     # TypeScript source
│   ├── card.ts              # <sonarr-hacs-card> main element + customCards registration
│   ├── editor.ts            # Visual card editor
│   ├── sonarr-api.ts        # WS reads via hass.connection, writes via hass.callService
│   ├── types.ts, ha-types.ts
│   └── components/          # poster, grid, detail panel (with season rows), filter chips
├── tests/                   # pytest suite, one file per backend module
├── rollup.config.js, tsconfig.json, package.json, pytest.ini, conftest.py
```

**Data-flow contract (unchanged from Radarr):**
- **Reads** (card → backend): `hass.connection.sendMessagePromise()` → custom WS handler → coordinator **cache** (no Sonarr API hit). Filter/sort/search happen server-side over cache.
- **Live lookup** (adding shows): the one read path that hits Sonarr directly — `/series/lookup`, not cached.
- **Writes**: `hass.callService()` → `services.py` → `api.py` → Sonarr → `coordinator.async_request_refresh()`.
- API key lives only in the HA config entry; **never sent to the browser**.
- One config entry = one Sonarr instance = one card, keyed by `entry_id`. Card auto-detects the entry via `config_entries/get`.
- `__init__.py` self-registers the card JS via `add_extra_js_url` with a `?v=N` cache-buster. **Bump the version constant on every rebuilt card.**

**Naming:** domain `sonarr_hacs`, card element `sonarr-hacs-card`, WS prefix `sonarr_hacs/...`, classes `Sonarr*`. File names parallel `radarr-hacs` so the repos stay diffable.

---

## Backend (Python integration)

### `api.py` — Sonarr v3 client
Base `<host>/api/v3`, header `X-Api-Key`. Series are identified by **`tvdbId`** (not tmdbId).

| Method | Endpoint / command |
|--------|--------------------|
| `get_series()` | GET `/series` |
| `lookup(term)` | GET `/series/lookup?term=` (live, not cached) |
| `add_series(payload)` | POST `/series` |
| `delete_series(id, delete_files)` | DELETE `/series/{id}?deleteFiles=` |
| `get_queue()` | GET `/queue?pageSize=1000` → `records` (reference `seriesId`/`episodeId`) |
| `get_quality_profiles()` | GET `/qualityprofile` |
| `get_root_folders()` | GET `/rootfolder` |
| `toggle_series_monitored(id, monitored)` | GET `/series/{id}`, set `monitored`, PUT back |
| `toggle_season_monitored(id, season_number, monitored)` | GET `/series/{id}`, set `monitored` on the matching `seasons[]` entry, PUT back |
| `trigger_series_search(id)` | POST `/command` `{name: "SeriesSearch", seriesId}` |
| `trigger_season_search(id, season_number)` | POST `/command` `{name: "SeasonSearch", seriesId, seasonNumber}` |
| `test_connection()` | GET `/system/status` |

**Add payload (v4):**
```json
{
  "tvdbId": <int>, "title": "<str>",
  "qualityProfileId": <int>, "rootFolderPath": "<str>",
  "monitored": <bool>, "seasonFolder": true, "seriesType": "standard",
  "addOptions": { "monitor": "<scope>", "searchForMissingEpisodes": true }
}
```
`<scope>` ∈ `all | future | missing | existing | firstSeason | latestSeason | none`.

### `coordinator.py`
Polls `series`, `quality_profiles`, `root_folders`, `queue` every 30s via `asyncio.gather`, caches the dict. Raises `UpdateFailed` on error.

### `websocket_api.py`
- `sonarr_hacs/get_series` — serves cached series; applies optional `search` (title contains), `filter`, `sort`; annotates each series with queue/progress (`inQueue`, missing/total counts).
- `sonarr_hacs/search_series` — calls `lookup`, marks each result `inLibrary` by tvdbId.
- `sonarr_hacs/get_config` — returns `quality_profiles` + `root_folders` from cache.

**Filter derivation (series level)** from season/episode statistics:
- **Available** = `monitored` and no missing monitored episodes (complete).
- **Missing** = `monitored` and has missing monitored episodes.
- **Downloading** = has an episode in the queue (`inQueue`).
- **Unmonitored** = not `monitored`.
- **All** = no filter.

**Sort** options: `added`, `title`, `year`, `status` (parallel to Radarr).

### `services.py` (automatable; each refreshes the coordinator)
| Service | Parameters |
|---------|-----------|
| `add_series` | `entry_id`, `tvdb_id`, `title`, `quality_profile_id`, `root_folder`, `monitor` (scope), `monitored` (opt, default true) |
| `delete_series` | `entry_id`, `series_id`, `delete_files` (opt, default false) |
| `refresh_library` | `entry_id` |
| `toggle_monitored` | `entry_id`, `series_id`, `monitored`, `season_number` (opt — season vs series) |
| `trigger_search` | `entry_id`, `series_id`, `season_number` (opt — season vs series) |

`services.yaml` provides matching selectors/metadata for Developer Tools → Services.

### `sensor.py` — 3 summary sensors per config entry
| Sensor | Value |
|--------|-------|
| `total_series` | count of series in the library |
| `missing_episodes` | sum of missing monitored episodes across all series |
| `downloading` | count of episodes currently in the queue |

---

## Frontend (Lit card)

Same Rollup build (`src/card.ts` → committed ES module in `www/`), same TypeScript config, same component decomposition as Radarr.

**Header & poster grid — identical.** Glassmorphism header (title, library search, `+ Add`, refresh), filter-chip row with counts, responsive poster grid (`columns`, `poster_radius`, status badges), "View all" → full-screen dialog, 15s auto-refresh while anything is downloading.

**Library search → live lookup fallthrough — identical behavior.** Typing filters cached library instantly; no match (or explicit "Search Sonarr →") debounces into `/series/lookup`. Same generation-guard/debounce as Radarr's TMDB fallthrough.

**Detail panel — expandable season rows (option B).** Click a series → inline panel in the row: poster, title/year, network + status (Continuing/Ended), ratings, overview, then a list of **season rows** (monitor toggle, `fileCount/episodeCount` progress, per-season search button). Series-level actions at the bottom: monitor series, search all, delete (two-step confirm).

**Add flow.** Add mode → search Sonarr → click result → panel shows **quality profile** dropdown, **root folder** dropdown, **monitor scope** dropdown (All / Future / Missing / Existing / First Season / Latest Season / None), **monitored** toggle, **Add** button. Maps to the add payload above.

**Config options** (visual editor + YAML, defaults set in `setConfig()`):
| Option | Default | Notes |
|--------|---------|-------|
| `entry_id` | — | auto-filled by editor |
| `card_title` | `Sonarr` | |
| `columns` | `4` | 2–8 |
| `page_size` | `25` | before "View all" |
| `default_sort` | `added` | added / title / year / status |
| `default_filter` | `all` | all / available / missing / downloading / unmonitored |
| `poster_radius` | `8` | px |
| `show_status_badges` | `true` | |
| `show_filter_counts` | `true` | |
| `show_quality` | `true` | quality profile name in panel |
| `show_file_info` | `true` | **repurposed**: series size-on-disk + episode counts |
| `show_refresh_button` | `true` | |

---

## Testing

pytest suite parallel to Radarr, one file per backend module: `test_api`, `test_coordinator`, `test_websocket_api`, `test_services`, `test_sensor`, `test_config_flow`, `test_init`. Sonarr HTTP stubbed with `aioresponses`; HA wiring via `pytest-homeassistant-custom-component` (`asyncio_mode=auto`). `conftest.py` appends the repo's `custom_components/` onto the package path so HA's loader discovers `sonarr_hacs`. New coverage for the season-level toggle/search paths and the filter-derivation logic.

---

## Open items / future (out of scope for v1)

- Per-episode drill-down UI (additive; backend already exposes seasons).
- Anime/daily `seriesType` handling.
- Sonarr v3 language-profile support.
