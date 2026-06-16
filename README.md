# Sonarr Card

A Home Assistant integration that gives you full Sonarr control from a single Lovelace card — browse your series library, search for new shows, add them, manage season monitoring, and watch downloads without leaving your dashboard.

## Features

- **Poster grid** — browse your series with filter tabs (All / Available / Missing / Downloading / Unmonitored)
- **Inline detail panel** — click any poster to expand network, status, overview, and per-season controls right in the grid
- **Season management** — monitor/unmonitor and search each season individually, or the whole series
- **Unified search** — filters your library instantly; falls through to Sonarr's lookup for shows not in your collection
- **Add series** — pick quality profile, root folder, and a monitor scope (all / future / missing / first season / latest season / none), then add directly from the card
- **Download progress** — active downloads auto-refresh every 15 seconds
- **Two-step delete** — confirm before removing a series
- **Summary sensors** — `total_series`, `missing_episodes`, `downloading` per Sonarr instance
- **Automatable services** — add, delete, refresh, toggle monitored (series or season), and trigger search
- **Multi-instance** — one card per Sonarr instance
- **Fully adaptive** — uses HA CSS variables, works with any theme

## Requirements

- Home Assistant 2024.1 or later
- Sonarr v4 or later

## Installation

1. Install via [HACS](https://hacs.xyz) (add this repo as a custom Integration repository)
2. Download **Sonarr Card** and restart Home Assistant
3. Go to **Settings → Devices & Services → Add Integration → Sonarr Card**
4. Enter your Sonarr URL (e.g. `http://192.168.1.10:8989`) and API key
5. Add the **Sonarr Card** to any dashboard — the card JS loads automatically, no resource entry needed

## Card Configuration

The visual editor auto-populates all fields and auto-detects your Sonarr instance.

| Option | Default | Description |
|--------|---------|-------------|
| `entry_id` | — | Integration entry ID (auto-filled by the editor) |
| `card_title` | `Sonarr` | Card header title |
| `columns` | `4` | Poster grid columns (2–8) |
| `page_size` | `25` | Series shown before "View all" |
| `default_sort` | `added` | added / title / year / status |
| `default_filter` | `all` | all / available / missing / downloading / unmonitored |
| `poster_radius` | `8` | Poster corner radius in px |
| `show_status_badges` | `true` | Status badge on each poster |
| `show_filter_counts` | `true` | Series counts on filter tabs |
| `show_quality` | `true` | Quality profile name in the detail panel |
| `show_file_info` | `true` | Size on disk and episode counts in the detail panel |
| `show_refresh_button` | `true` | Manual refresh button in the header |

## Sensors

| Sensor | Description |
|--------|-------------|
| `sensor.sonarr_total_series` | Total number of series in the library |
| `sensor.sonarr_missing_episodes` | Missing episodes across monitored series |
| `sensor.sonarr_downloading` | Episodes currently downloading |

## Services

| Service | Parameters | Description |
|---------|------------|-------------|
| `sonarr_hacs.add_series` | `entry_id`, `tvdb_id`, `title`, `quality_profile_id`, `root_folder`, `monitor`, `monitored` | Add a series |
| `sonarr_hacs.delete_series` | `entry_id`, `series_id`, `delete_files` (optional) | Remove a series |
| `sonarr_hacs.refresh_library` | `entry_id` | Trigger a full library refresh |
| `sonarr_hacs.toggle_monitored` | `entry_id`, `series_id`, `monitored`, `season_number` (optional) | Set monitored state on a series or season |
| `sonarr_hacs.trigger_search` | `entry_id`, `series_id`, `season_number` (optional) | Search for a series or season now |
