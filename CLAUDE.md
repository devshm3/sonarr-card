# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Home Assistant HACS integration that exposes full **Sonarr** control from a single Lovelace card — browse the series library, search for new shows, add them, monitor downloads, and manage seasons/episodes without leaving the dashboard.

This project is a deliberate port of the sibling project at `/home/devin/projects/radarr-hacs` (Radarr/movies). **The card must stay almost identical in look and feel** so users running both keep a streamlined, consistent dashboard. When in doubt about layout, styling, config options, build setup, or backend structure, mirror `radarr-hacs` exactly. The *only* intended divergence is the domain model: Radarr's flat "one movie = one file" maps onto Sonarr's nested **series → seasons → episodes**, and how the card presents and acts on that hierarchy (the "season format") is the one area to design rather than copy. Read the reference repo before changing architecture; do not re-derive it.

The starting directory is empty — scaffold it against the radarr-hacs structure below.

## Repository layout (target, mirrored from radarr-hacs)

The repo ships a Python custom component **and** a compiled Lit card together:

```
custom_components/sonarr_hacs/
  __init__.py          # Setup: registers static path, injects card JS, WS commands, services
  manifest.json        # domain "sonarr_hacs", config_flow: true, iot_class local_polling
  config_flow.py       # UI wizard: host + api_key + display name; verifies via /system/status
  const.py             # DOMAIN, DEFAULT_POLL_INTERVAL
  api.py               # Async aiohttp Sonarr v3 client (X-Api-Key header, /api/v3 base)
  coordinator.py       # DataUpdateCoordinator — polls Sonarr every 30s, caches data
  websocket_api.py     # Custom WS commands the card reads from (no Sonarr hit — serves cache)
  services.py          # Automatable HA services (write actions), each refreshes the coordinator
  sensor.py            # Summary sensors per config entry
  services.yaml        # Service metadata for Developer Tools → Services
  strings.json + translations/en.json
  www/                 # Compiled card JS is built into here (committed to the repo)
src/                   # TypeScript source for the card
  card.ts              # Main <sonarr-hacs-card> Lit element + registers customCards
  editor.ts            # Visual card editor
  sonarr-api.ts        # Thin client: WS reads via hass.connection, writes via hass.callService
  types.ts, ha-types.ts
  components/          # poster grid, detail panel, filter chips, etc.
tests/                 # pytest suite (one file per backend module)
rollup.config.js, tsconfig.json, package.json, hacs.json, pytest.ini, conftest.py
```

## Commands

Frontend (Lit card, bundled with Rollup → ES module in `custom_components/sonarr_hacs/www/`):
```
npm install
npm run build        # rollup -c  → compiles src/card.ts to the www/ card JS
npm run watch        # rollup -c --watch  → rebuild on change during dev
```
The compiled card JS **is committed** (HACS ships it; there is no build step on the user's HA). Always `npm run build` after touching `src/` and commit the output.

Backend (Python, pytest with `pytest-homeassistant-custom-component`):
```
pip install -r requirements_test.txt
pytest                                   # full suite (asyncio_mode=auto, no decorators needed)
pytest tests/test_api.py                 # single file
pytest tests/test_api.py::test_name -v   # single test
```
`conftest.py` appends this repo's `custom_components/` onto the `custom_components` package path so HA's integration loader can discover `sonarr_hacs` during tests — keep it.

Live HA dev environment (Docker, gitignored under `dev/`, mirror radarr-hacs):
```
cd dev && docker compose up    # HA at http://localhost:8123, mounts custom_components/sonarr_hacs into /config
```

## Architecture: the data-flow contract

This is the non-obvious part, and it is identical to radarr-hacs — preserve it:

- **Reads** (card → backend): the card calls `hass.connection.sendMessagePromise()` against custom WebSocket commands in `websocket_api.py`. Those handlers serve the **coordinator's cached data** — they do **not** call Sonarr. Filtering, sorting, and search-within-library happen server-side in the WS handler over cached data.
- **Live lookup** (adding new shows): the `lookup` WS command is the one read path that hits Sonarr's API directly (it is not in the cache), used to find series not yet in the library.
- **Writes** (add / delete / toggle monitored / trigger search): the card calls `hass.callService()` → `services.py` → `api.py` → Sonarr, then calls `coordinator.async_request_refresh()` so the next poll/read reflects the change.
- The API key lives only in the HA config entry. **It is never sent to the browser.** Never add a code path that exposes it client-side.
- One config entry = one Sonarr instance = one card; everything is keyed by `entry_id`. The card auto-detects the entry via `config_entries/get`, so users never type the entry ID.
- The integration self-registers its card JS via `add_extra_js_url` with a `?v=N` cache-buster in `__init__.py`. **Bump that version constant whenever you ship a rebuilt card**, or browsers serve stale JS.

## The Sonarr divergence (series / seasons / episodes)

Radarr models a movie as one row with `hasFile`, `tmdbId`, and an optional `movieFile`. Sonarr is hierarchical and uses different identifiers — this is where porting requires real work, not search-and-replace:

- **Series, not movies.** Endpoints are `/series` and `/series/lookup`; the external id is **`tvdbId`** (not `tmdbId`). The add payload needs `tvdbId`, `title`, `qualityProfileId`, `rootFolderPath`, `monitored`, `seasonFolder`, `seriesType`, a `seasons` array, and `addOptions` (`searchForMissingEpisodes`, `monitor`).
- **Seasons** are the new middle layer. Each series carries `seasons[]`, each with `seasonNumber`, `monitored`, and a `statistics` block (`episodeCount`, `episodeFileCount`, `totalEpisodeCount`, `sizeOnDisk`, `percentOfEpisodes`). There is no single `hasFile`; "available / missing / downloading" must be **derived** from season/episode statistics.
- **Episodes** sit under seasons via `/episode?seriesId=` and `/episodefile`. Queue items reference `seriesId`/`episodeId` rather than a movie id.
- **Search commands** differ: `SeriesSearch`, `SeasonSearch`, `EpisodeSearch` (Radarr used `MoviesSearch`). Monitored toggles can apply at series *or* season granularity.

**Open design decision — do not invent an answer:** how the card surfaces and acts on the season hierarchy (the "season format") is the one thing intentionally not yet decided. Options range from treating each series as a single poster (Radarr-like, season detail inside the panel) to exposing per-season monitoring/search controls. Settle this through the brainstorming/design process before building the season-facing parts of `websocket_api.py`, `sensor.py`, and the detail component — everything else should track radarr-hacs closely.

## Conventions

- Rename consistently when porting: domain `sonarr_hacs`, card element `sonarr-hacs-card`, WS command prefix `sonarr_hacs/...`, classes `Sonarr*`. Keep file names parallel to radarr-hacs so the two repos stay diffable.
- The card styles to HA CSS variables (`--card-background-color`, `--primary-color`, `--primary-text-color`, etc.) with a glassmorphism default — it must adapt to any theme. Don't hardcode colors that break theming.
- Every config option has a default in `setConfig()` and a field in the visual editor; the YAML and editor must stay in sync (as in radarr-hacs).
