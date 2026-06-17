# Sonarr Card

A Home Assistant integration that gives you full Sonarr control from a single Lovelace card — browse your series library, search for new shows, add them with a monitor scope, watch downloads, and manage seasons without leaving your dashboard.

[![Open your Home Assistant instance and add this integration.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=devshm3&repository=sonarr-card&category=integration)

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/devshm3)

![Sonarr Card](docs/images/hero.png)

<!-- Screenshot files live in docs/images/ — see docs/images/README.md for the
     expected filenames. Replace any placeholder that 404s with your own capture. -->

## Features

- **Poster grid** — browse your full series library with filter tabs (All / Available / Missing / Downloading / Unmonitored)
- **Inline detail panel** — click any poster to expand network, status, overview, and per-season controls right in the grid
- **Season management** — monitor/unmonitor and search each season individually, or the whole series at once
- **Unified search** — filters your library instantly; falls through to Sonarr's lookup for shows not in your collection
- **Add series** — pick quality profile, root folder, and a monitor scope (all / future / missing / first season / latest season / none), then add directly from the card
- **Download progress** — active downloads show progress and auto-refresh every 15 seconds
- **Monitored toggle** — flip a series (or a single season) between monitored and unmonitored without leaving the card
- **Manual search** — trigger Sonarr to search for a specific series or season immediately
- **Two-step delete** — confirm before removing a series from Sonarr
- **Summary sensors** — `total_series`, `missing_episodes`, `downloading` per Sonarr instance
- **Automatable services** — add, delete, refresh, toggle monitored, and trigger search via HA services
- **Multi-instance** — one card per Sonarr instance (e.g. anime + standard libraries)
- **Two looks** — choose **Glass** (theme-adaptive translucent) or **Material You** (MD3, auto light/dark)
- **Fully adaptive** — uses HA CSS variables, works with any theme

## Appearance

Choose the card's look in the visual editor (or with `appearance:` in YAML).
**Glass** adapts to your Home Assistant theme; **Material You** renders Material
Design 3 surfaces and auto-switches between light and dark with your HA mode.

### Glass

| Dark | Light |
|------|-------|
| ![Glass appearance, dark mode](docs/images/glass-dark.png) | ![Glass appearance, light mode](docs/images/glass-light.png) |

### Material You

| Dark | Light |
|------|-------|
| ![Material You appearance, dark mode](docs/images/material-dark.png) | ![Material You appearance, light mode](docs/images/material-light.png) |

### Other views

| Inline detail panel | Add a series (Sonarr lookup) |
|---------------------|------------------------------|
| ![Inline series detail panel with season rows](docs/images/detail-panel.png) | ![Add series via Sonarr lookup](docs/images/add-series.png) |

## Requirements

- Home Assistant 2024.1 or later
- Sonarr v4 or later

## Installation

### Via HACS (recommended)

1. Click the badge above, or open HACS → Integrations → ⋮ → Custom repositories, add `https://github.com/devshm3/sonarr-card`, category **Integration**
2. Download **Sonarr Card** and restart Home Assistant
3. Go to **Settings → Devices & Services → Add Integration → Sonarr Card**
4. Enter your Sonarr URL (e.g. `http://192.168.1.10:8989`) and API key
5. Add the **Sonarr Card** to any dashboard — the card JS loads automatically, no resource entry needed

### Manual

1. Copy `custom_components/sonarr_hacs/` into your HA config `custom_components/` directory
2. Restart Home Assistant
3. Configure the integration via **Settings → Devices & Services → Add Integration → Sonarr Card**

## Card Configuration

The visual editor auto-populates all fields. The card auto-detects your Sonarr instance — no manual entry ID lookup needed.

### YAML options

```yaml
type: custom:sonarr-hacs-card
entry_id: <your_entry_id>        # auto-filled by the editor
card_title: Sonarr               # optional header override
appearance: glass                # glass | material (Material You; auto light/dark)
columns: 4                       # poster grid columns (2–8)
page_size: 25                    # series shown before "View all"
default_sort: added              # added | title | year | status
default_filter: all              # all | available | missing | downloading | unmonitored
poster_radius: 8                 # poster corner radius in px
show_status_badges: true         # status overlay on posters
show_filter_counts: true         # series counts on filter tabs
show_quality: true               # quality profile in series detail
show_file_info: true             # size on disk and episode counts in series detail
show_refresh_button: true        # manual refresh button in header
```

### Option reference

| Option | Default | Description |
|--------|---------|-------------|
| `entry_id` | — | Integration entry ID (auto-filled by the editor) |
| `card_title` | `Sonarr` | Card header title |
| `appearance` | `glass` | Card look: Glass (theme-adaptive translucent) or Material You (MD3, auto light/dark) |
| `columns` | `4` | Poster grid columns (2–8) |
| `page_size` | `25` | Series shown before "View all" (10 / 15 / 25 / 50) |
| `default_sort` | `added` | Initial sort order |
| `default_filter` | `all` | Active filter tab on load |
| `poster_radius` | `8` | Poster corner radius in px |
| `show_status_badges` | `true` | Coloured status badge on each poster |
| `show_filter_counts` | `true` | Series count bubble on each filter tab |
| `show_quality` | `true` | Quality profile name in the detail panel |
| `show_file_info` | `true` | Size on disk and episode counts in the detail panel |
| `show_refresh_button` | `true` | Manual refresh button in the card header |

## Sensors

The integration creates three sensors per configured Sonarr instance:

| Sensor | Description |
|--------|-------------|
| `sensor.sonarr_total_series` | Total number of series in the library |
| `sensor.sonarr_missing_episodes` | Missing episodes across monitored series |
| `sensor.sonarr_downloading` | Episodes currently downloading |

## Services

| Service | Parameters | Description |
|---------|------------|-------------|
| `sonarr_hacs.add_series` | `entry_id`, `tvdb_id`, `title`, `quality_profile_id`, `root_folder`, `monitor`, `monitored` | Add a series to Sonarr (`monitor` sets the scope: all / future / missing / first season / latest season / none) |
| `sonarr_hacs.delete_series` | `entry_id`, `series_id`, `delete_files` (optional) | Remove a series from Sonarr |
| `sonarr_hacs.refresh_library` | `entry_id` | Trigger a full library refresh |
| `sonarr_hacs.toggle_monitored` | `entry_id`, `series_id`, `monitored`, `season_number` (optional) | Set monitored state on a series, or a single season when `season_number` is given |
| `sonarr_hacs.trigger_search` | `entry_id`, `series_id`, `season_number` (optional) | Trigger Sonarr to search for a series, or a single season when `season_number` is given |

All services are available under **Developer Tools → Services** in Home Assistant.
