# Sonarr HACS — Plan 2: Lovelace Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Lit 3 / TypeScript Lovelace card that lets HA users browse their Sonarr series library, search and add shows, and manage season monitoring — compiled to a single JS file served by the Python backend (Plan 1).

**Architecture:** One compiled output file (`custom_components/sonarr_hacs/www/sonarr-hacs-card.js`) bundled from TypeScript in `src/`. State lives in the top-level `SonarrHacsCard` element; sub-components are stateless Lit elements receiving data via properties and emitting custom events. Reads use the `sonarr_hacs/*` WebSocket commands; writes use `hass.callService()`. The detail panel expands inline within the poster grid row (not a modal); a full-screen dialog backs "View all". Visually identical to the Radarr card. There are no JS unit tests; verification at each step is `npm run build` succeeding (TypeScript compiles clean) plus the commit.

**Tech Stack:** Lit 3.1, TypeScript 5, Rollup 4, `@rollup/plugin-node-resolve`, `@rollup/plugin-typescript`, `@rollup/plugin-terser`.

**Reference:** Port of `/home/devin/projects/radarr-hacs` `src/`. The card logic is near-identical; the divergence is the **series-detail** component (season rows + monitor-scope add form) and series/season typing. Full source is given here because `movie`/`movies` → `series` cannot be sed-renamed safely (the array and loop variable would collide).

**Prerequisite:** Plan 1 (backend) is complete — the `sonarr_hacs/get_series`, `sonarr_hacs/search_series`, `sonarr_hacs/get_config` WS commands and the `add_series` / `delete_series` / `toggle_monitored` / `trigger_search` services exist and return the documented shapes.

---

## File Structure

```
src/
  card.ts                       ← main card element (sonarr-hacs-card)
  editor.ts                     ← card editor (sonarr-hacs-card-editor)
  types.ts                      ← Series, Season, QualityProfile, RootFolder, CardConfig
  ha-types.ts                   ← minimal HomeAssistant interface
  sonarr-api.ts                 ← WS sendMessagePromise + callService wrappers
  components/
    filter-chips.ts             ← sonarr-filter-chips
    series-poster.ts            ← sonarr-series-poster (status badge)
    series-detail.ts            ← sonarr-series-detail (season rows + add form)
package.json, tsconfig.json, rollup.config.js
custom_components/sonarr_hacs/www/sonarr-hacs-card.js   ← compiled output (committed)
```

---

### Task 1: Build Toolchain

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `rollup.config.js`
- Create: `src/card.ts` (minimal stub — proves pipeline)

- [ ] **Step 1: Write package.json**

```json
{
  "name": "sonarr-hacs-card",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "rollup -c",
    "watch": "rollup -c --watch"
  },
  "devDependencies": {
    "@rollup/plugin-node-resolve": "^15.2.3",
    "@rollup/plugin-terser": "^0.4.4",
    "@rollup/plugin-typescript": "^12.3.0",
    "lit": "^3.1.0",
    "rollup": "^4.12.0",
    "tslib": "^2.8.1",
    "typescript": "^5.3.3"
  }
}
```

- [ ] **Step 2: Write tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2019",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "experimentalDecorators": true,
    "useDefineForClassFields": false,
    "lib": ["ES2019", "DOM"],
    "strict": true,
    "declaration": false,
    "skipLibCheck": true
  },
  "include": ["src/**/*.ts"]
}
```

`useDefineForClassFields: false` is required for Lit decorators to work.

- [ ] **Step 3: Write rollup.config.js**

```javascript
import typescript from '@rollup/plugin-typescript';
import resolve from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';

export default {
  input: 'src/card.ts',
  output: {
    file: 'custom_components/sonarr_hacs/www/sonarr-hacs-card.js',
    format: 'es',
    sourcemap: false,
  },
  plugins: [
    typescript({ tsconfig: './tsconfig.json' }),
    resolve(),
    terser(),
  ],
};
```

- [ ] **Step 4: Write minimal src/card.ts stub**

```typescript
import { LitElement, html } from 'lit';
import { customElement } from 'lit/decorators.js';

@customElement('sonarr-hacs-card')
export class SonarrHacsCard extends LitElement {
  render() {
    return html`<div style="padding:16px;color:var(--primary-text-color)">Sonarr Card</div>`;
  }
}

(window as any).customCards = (window as any).customCards || [];
(window as any).customCards.push({
  type: 'sonarr-hacs-card',
  name: 'Sonarr Card',
  description: 'Browse and manage your Sonarr series library',
  preview: false,
});
```

- [ ] **Step 5: Install dependencies**

Run: `npm install`
Expected: `node_modules/` created, no errors.

- [ ] **Step 6: Verify build pipeline**

Run: `npm run build`
Expected: `custom_components/sonarr_hacs/www/sonarr-hacs-card.js` created, no TypeScript errors.

- [ ] **Step 7: Commit**

```bash
git add package.json tsconfig.json rollup.config.js src/card.ts custom_components/sonarr_hacs/www/sonarr-hacs-card.js
git commit -m "feat: Lit/Rollup build toolchain for the Sonarr card"
```

---

### Task 2: Types + HA API Layer

**Files:**
- Create: `src/types.ts`
- Create: `src/ha-types.ts`
- Create: `src/sonarr-api.ts`

- [ ] **Step 1: Write src/types.ts**

```typescript
export interface SeasonStatistics {
  episodeCount: number;
  episodeFileCount: number;
  totalEpisodeCount: number;
  sizeOnDisk: number;
  percentOfEpisodes: number;
}

export interface Season {
  seasonNumber: number;
  monitored: boolean;
  statistics?: SeasonStatistics;
}

export interface SeriesStatistics {
  seasonCount: number;
  episodeCount: number;
  episodeFileCount: number;
  totalEpisodeCount: number;
  sizeOnDisk: number;
  percentOfEpisodes: number;
}

export interface Series {
  id: number;
  tvdbId: number;
  title: string;
  year: number;
  overview: string;
  network?: string;
  status?: string;
  genres?: string[];
  ratings?: { value: number; votes: number };
  images: Array<{ coverType: string; remoteUrl: string }>;
  monitored: boolean;
  added: string;
  statistics?: SeriesStatistics;
  seasons: Season[];
  qualityProfileId?: number;
  inLibrary?: boolean;
  inQueue?: boolean;
  missingCount?: number;
  queueItem?: {
    size: number;
    sizeleft: number;
    timeleft?: string;
    status: string;
    episodes: number;
  };
}

export interface QualityProfile {
  id: number;
  name: string;
}

export interface RootFolder {
  path: string;
  freeSpace: number;
}

export type MonitorScope =
  | 'all' | 'future' | 'missing' | 'existing'
  | 'firstSeason' | 'latestSeason' | 'none';

export interface CardConfig {
  entry_id: string;
  columns?: number;
  default_sort?: 'title' | 'added' | 'year' | 'status';
  default_filter?: string;
  show_status_badges?: boolean;
  poster_radius?: number;
  card_title?: string;
  page_size?: number;
  show_quality?: boolean;
  show_file_info?: boolean;
  show_filter_counts?: boolean;
  show_refresh_button?: boolean;
}
```

- [ ] **Step 2: Write src/ha-types.ts**

```typescript
export interface HomeAssistant {
  connection: {
    sendMessagePromise<T>(msg: Record<string, unknown>): Promise<T>;
  };
  callService(
    domain: string,
    service: string,
    data?: Record<string, unknown>
  ): Promise<void>;
  states: Record<string, { state: string; attributes: Record<string, unknown> }>;
  language: string;
}
```

- [ ] **Step 3: Write src/sonarr-api.ts**

```typescript
import type { HomeAssistant } from './ha-types.js';
import type { Series, QualityProfile, RootFolder, MonitorScope } from './types.js';

interface GetSeriesOptions {
  filter?: string;
  sort?: string;
  search?: string;
}

export async function getSeries(
  hass: HomeAssistant,
  entryId: string,
  options: GetSeriesOptions = {}
): Promise<Series[]> {
  const msg: Record<string, unknown> = {
    type: 'sonarr_hacs/get_series',
    entry_id: entryId,
  };
  if (options.filter && options.filter !== 'all') msg['filter'] = options.filter;
  if (options.sort) msg['sort'] = options.sort;
  if (options.search) msg['search'] = options.search;
  const resp = await hass.connection.sendMessagePromise<{ series: Series[] }>(msg);
  return resp.series;
}

export async function searchSeries(
  hass: HomeAssistant,
  entryId: string,
  term: string
): Promise<Series[]> {
  const resp = await hass.connection.sendMessagePromise<{ results: Series[] }>({
    type: 'sonarr_hacs/search_series',
    entry_id: entryId,
    term,
  });
  return resp.results.map(s => {
    const inLibrary = (s.id ?? 0) > 0;
    return { ...s, inLibrary, id: inLibrary ? s.id : -(s.tvdbId ?? 0) };
  });
}

export async function getConfig(
  hass: HomeAssistant,
  entryId: string
): Promise<{ quality_profiles: QualityProfile[]; root_folders: RootFolder[] }> {
  return hass.connection.sendMessagePromise({
    type: 'sonarr_hacs/get_config',
    entry_id: entryId,
  });
}

export async function addSeries(
  hass: HomeAssistant,
  entryId: string,
  series: Series,
  qualityProfileId: number,
  rootFolder: string,
  monitor: MonitorScope,
  monitored = true
): Promise<void> {
  await hass.callService('sonarr_hacs', 'add_series', {
    entry_id: entryId,
    tvdb_id: series.tvdbId,
    title: series.title,
    quality_profile_id: qualityProfileId,
    root_folder: rootFolder,
    monitor,
    monitored,
  });
}

export async function deleteSeries(
  hass: HomeAssistant,
  entryId: string,
  seriesId: number,
  deleteFiles = false
): Promise<void> {
  await hass.callService('sonarr_hacs', 'delete_series', {
    entry_id: entryId,
    series_id: seriesId,
    delete_files: deleteFiles,
  });
}

export async function toggleMonitored(
  hass: HomeAssistant,
  entryId: string,
  seriesId: number,
  monitored: boolean,
  seasonNumber?: number
): Promise<void> {
  const data: Record<string, unknown> = {
    entry_id: entryId,
    series_id: seriesId,
    monitored,
  };
  if (seasonNumber !== undefined) data['season_number'] = seasonNumber;
  await hass.callService('sonarr_hacs', 'toggle_monitored', data);
}

export async function triggerSearch(
  hass: HomeAssistant,
  entryId: string,
  seriesId: number,
  seasonNumber?: number
): Promise<void> {
  const data: Record<string, unknown> = {
    entry_id: entryId,
    series_id: seriesId,
  };
  if (seasonNumber !== undefined) data['season_number'] = seasonNumber;
  await hass.callService('sonarr_hacs', 'trigger_search', data);
}
```

- [ ] **Step 4: Verify build**

Run: `npm run build`
Expected: no TypeScript errors (the stub card.ts still builds; new files are not yet imported).

- [ ] **Step 5: Commit**

```bash
git add src/types.ts src/ha-types.ts src/sonarr-api.ts custom_components/sonarr_hacs/www/sonarr-hacs-card.js
git commit -m "feat: TypeScript types and WebSocket/service API layer"
```

---

### Task 3: Filter Chips + Series Poster

**Files:**
- Create: `src/components/filter-chips.ts`
- Create: `src/components/series-poster.ts`

- [ ] **Step 1: Write src/components/filter-chips.ts**

```typescript
import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

const FILTERS: Array<{ key: string; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'available', label: 'Available' },
  { key: 'missing', label: 'Missing' },
  { key: 'downloading', label: 'Downloading' },
  { key: 'unmonitored', label: 'Unmonitored' },
];

@customElement('sonarr-filter-chips')
export class SonarrFilterChips extends LitElement {
  @property() activeFilter = 'all';
  @property({ attribute: false }) counts?: Record<string, number>;

  static styles = css`
    :host { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 16px; }
    button {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 20px;
      color: var(--secondary-text-color);
      cursor: pointer;
      font-size: 0.82rem;
      letter-spacing: 0.02em;
      padding: 4px 14px;
      transition: background 0.15s, color 0.15s, border-color 0.15s;
    }
    button:hover { background: rgba(255, 255, 255, 0.1); color: var(--primary-text-color); }
    button.active {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font-weight: 600;
    }
    .count { opacity: 0.7; margin-left: 5px; font-size: 0.78rem; }
  `;

  render() {
    return html`${FILTERS.map(f => html`
      <button
        class=${f.key === this.activeFilter ? 'active' : ''}
        @click=${() => this._select(f.key)}
      >${f.label}${this.counts ? html`<span class="count">${this.counts[f.key] ?? 0}</span>` : ''}</button>
    `)}`;
  }

  private _select(key: string) {
    this.dispatchEvent(new CustomEvent('filter-change', {
      detail: key, bubbles: true, composed: true,
    }));
  }
}
```

- [ ] **Step 2: Write src/components/series-poster.ts**

```typescript
import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { Series } from '../types.js';

function seriesStatus(s: Series): 'available' | 'downloading' | 'missing' | 'unmonitored' {
  if (s.inQueue) return 'downloading';
  if (!s.monitored) return 'unmonitored';
  if ((s.missingCount ?? 0) === 0) return 'available';
  return 'missing';
}

@customElement('sonarr-series-poster')
export class SonarrSeriesPoster extends LitElement {
  @property({ attribute: false }) series!: Series;
  @property({ type: Boolean }) selected = false;
  @property({ type: Boolean }) showBadge = true;
  @property({ type: Number }) radius = 8;

  static styles = css`
    :host { display: block; cursor: pointer; }
    .wrap {
      aspect-ratio: 2 / 3;
      border: 2px solid transparent;
      border-radius: var(--r, 8px);
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.25);
      overflow: hidden;
      position: relative;
      transition: border-color 0.15s, transform 0.15s, box-shadow 0.15s;
    }
    .wrap:hover { box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35); transform: scale(1.025); }
    .wrap.selected {
      border-color: var(--primary-color);
      box-shadow: 0 0 0 2px var(--primary-color), 0 6px 20px rgba(0, 0, 0, 0.35);
    }
    img {
      background: rgba(255, 255, 255, 0.04);
      display: block; height: 100%; object-fit: cover; width: 100%;
    }
    .badge {
      border-radius: 10px;
      bottom: 6px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.4);
      font-size: 0.62rem;
      font-weight: 700;
      left: 6px;
      letter-spacing: 0.05em;
      padding: 2px 7px;
      position: absolute;
      text-transform: uppercase;
    }
    .badge.available   { background: #43a047; color: #fff; }
    .badge.missing     { background: #757575; color: #fff; }
    .badge.downloading { background: #f57c00; color: #fff; }
    .badge.unmonitored { background: #555; color: #cfcfcf; }
  `;

  private get _poster(): string {
    return this.series?.images?.find(i => i.coverType === 'poster')?.remoteUrl ?? '';
  }

  render() {
    const status = seriesStatus(this.series);
    return html`
      <div
        class="wrap ${this.selected ? 'selected' : ''}"
        style="--r:${this.radius}px"
        @click=${() => this.dispatchEvent(new CustomEvent('poster-click', {
          detail: this.series, bubbles: true, composed: true,
        }))}
      >
        <img
          src=${this._poster}
          alt=${this.series.title}
          loading="lazy"
          @error=${(e: Event) => ((e.target as HTMLImageElement).style.visibility = 'hidden')}
        />
        ${this.showBadge && this.series.inLibrary !== false ? html`
          <span class="badge ${status}">${status}</span>
        ` : ''}
      </div>
    `;
  }
}
```

- [ ] **Step 3: Verify build**

Run: `npm run build`
Expected: no TypeScript errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/filter-chips.ts src/components/series-poster.ts custom_components/sonarr_hacs/www/sonarr-hacs-card.js
git commit -m "feat: filter chips and series poster components"
```

---

### Task 4: Series Detail Panel (season rows + add form)

**Files:**
- Create: `src/components/series-detail.ts`

This is the central Sonarr divergence. For an in-library series it shows season rows (per-season monitor toggle, progress, search) plus series-level actions (monitor series, search all, two-step delete). For a not-in-library search result it shows the add form with the monitor-scope dropdown.

Events dispatched (all `bubbles: true, composed: true`):
- `toggle-monitored` → `{ series, monitored, seasonNumber? }`
- `search-now` → `{ series, seasonNumber? }`
- `delete-series` → `series`
- `add-series` → `{ series, qualityProfileId, rootFolder, monitor, monitored }`
- `search-again` → `series`

- [ ] **Step 1: Write src/components/series-detail.ts**

```typescript
import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import type { Series, Season, QualityProfile, RootFolder, MonitorScope } from '../types.js';

const MONITOR_SCOPES: Array<{ value: MonitorScope; label: string }> = [
  { value: 'all', label: 'All Episodes' },
  { value: 'future', label: 'Future Episodes' },
  { value: 'missing', label: 'Missing Episodes' },
  { value: 'existing', label: 'Existing Episodes' },
  { value: 'firstSeason', label: 'First Season' },
  { value: 'latestSeason', label: 'Latest Season' },
  { value: 'none', label: 'None' },
];

@customElement('sonarr-series-detail')
export class SonarrSeriesDetail extends LitElement {
  @property({ type: Boolean, reflect: true }) open = false;
  @property({ attribute: false }) series?: Series;
  @property({ attribute: false }) qualityProfiles: QualityProfile[] = [];
  @property({ attribute: false }) rootFolders: RootFolder[] = [];
  @property({ type: Boolean }) showQuality = true;
  @property({ type: Boolean }) showFileInfo = true;

  @state() private _profileId?: number;
  @state() private _folder?: string;
  @state() private _monitor: MonitorScope = 'all';
  @state() private _monitored = true;
  @state() private _adding = false;
  @state() private _addError?: string;
  @state() private _confirmDelete = false;

  static styles = css`
    :host { display: block; }
    .panel {
      backdrop-filter: blur(8px);
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      display: grid;
      gap: 16px;
      grid-template-columns: auto 1fr;
      padding: 16px;
    }
    .poster img { border-radius: 8px; display: block; width: 120px; }
    h2 { font-size: 1.15rem; margin: 0 0 4px; color: var(--primary-text-color); }
    .meta { color: var(--secondary-text-color); font-size: 0.82rem; line-height: 1.6; }
    .overview { font-size: 0.88rem; line-height: 1.55; margin-top: 8px; color: var(--primary-text-color); }

    .seasons { grid-column: 1 / -1; margin-top: 4px; }
    .season-row {
      align-items: center;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      display: flex;
      gap: 10px;
      padding: 8px 2px;
    }
    .season-row .name { flex: 1; font-size: 0.88rem; }
    .season-row .count { color: var(--secondary-text-color); font-size: 0.8rem; }
    .toggle {
      background: rgba(255, 255, 255, 0.18);
      border: none; border-radius: 11px;
      cursor: pointer; flex-shrink: 0;
      height: 18px; position: relative; width: 32px;
      transition: background 0.15s;
    }
    .toggle.on { background: var(--primary-color); }
    .toggle::after {
      background: #fff; border-radius: 50%; content: '';
      height: 14px; width: 14px; position: absolute; top: 2px; left: 2px;
      transition: left 0.15s;
    }
    .toggle.on::after { left: 16px; }
    .icon-btn {
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px; color: var(--primary-text-color);
      cursor: pointer; flex-shrink: 0; font-size: 0.8rem; padding: 4px 8px;
    }
    .icon-btn:hover { background: rgba(255, 255, 255, 0.13); }

    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    button.action {
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 8px; color: var(--primary-text-color);
      cursor: pointer; font-size: 0.84rem; padding: 6px 14px;
      transition: background 0.15s;
    }
    button.action:hover { background: rgba(255, 255, 255, 0.12); }
    button.primary {
      background: var(--primary-color); border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    button.primary:disabled { opacity: 0.5; cursor: default; }
    button.danger { border-color: #f44336; color: #f44336; }

    .add-form { grid-column: 1 / -1; }
    .form-row { align-items: center; display: flex; gap: 10px; margin-bottom: 10px; }
    .form-row label { font-size: 0.84rem; min-width: 120px; color: var(--secondary-text-color); }
    select {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 6px; color: var(--primary-text-color);
      flex: 1; padding: 6px 10px;
    }
    .add-error { color: var(--error-color, #f44336); font-size: 0.8rem; margin-bottom: 8px; }
  `;

  private get _poster(): string {
    return this.series?.images?.find(i => i.coverType === 'poster')?.remoteUrl ?? '';
  }

  private get _rating(): string {
    const r = this.series?.ratings;
    return r && r.value ? `★ ${r.value.toFixed(1)}` : '';
  }

  private get _showAddForm(): boolean {
    return this.series?.inLibrary === false;
  }

  private _seasonCounts(season: Season): string {
    const st = season.statistics;
    if (!st) return '';
    return `${st.episodeFileCount}/${st.episodeCount}`;
  }

  private _sizeLabel(): string {
    const st = this.series?.statistics;
    if (!st) return '';
    const gb = st.sizeOnDisk / 1_000_000_000;
    return `${st.episodeFileCount}/${st.episodeCount} eps · ${gb.toFixed(1)} GB`;
  }

  render() {
    if (!this.series) return html``;
    const s = this.series;
    return html`
      <div class="panel">
        <div class="poster"><img src=${this._poster} alt=${s.title} /></div>
        <div>
          <h2>${s.title}${s.year ? html` <span style="font-weight:400;opacity:.7">(${s.year})</span>` : ''}</h2>
          <div class="meta">
            ${[
              s.network ?? '',
              s.status ?? '',
              this.showQuality ? (this.qualityProfiles.find(p => p.id === s.qualityProfileId)?.name ?? '') : '',
              this.showFileInfo ? this._sizeLabel() : '',
              this._rating,
            ].filter(Boolean).join(' · ')}
          </div>
          ${s.overview ? html`<div class="overview">${s.overview}</div>` : ''}
        </div>

        ${this._showAddForm ? this._renderAddForm(s) : this._renderManage(s)}
      </div>
    `;
  }

  private _renderManage(s: Series) {
    return html`
      <div class="seasons">
        ${(s.seasons ?? []).map(season => html`
          <div class="season-row">
            <button
              class="toggle ${season.monitored ? 'on' : ''}"
              title="Toggle monitored"
              @click=${() => this._toggleSeason(season)}
            ></button>
            <span class="name">${season.seasonNumber === 0 ? 'Specials' : `Season ${season.seasonNumber}`}</span>
            <span class="count">${this._seasonCounts(season)}</span>
            <button class="icon-btn" title="Search season" @click=${() => this._searchSeason(season)}>⌕</button>
          </div>
        `)}
        <div class="actions">
          <button class="action" @click=${this._toggleSeries}>
            ${s.monitored ? '◉ Monitored' : '◯ Unmonitored'}
          </button>
          <button class="action" @click=${this._searchSeries}>⌕ Search all</button>
          ${this._confirmDelete ? html`
            <button class="action danger" @click=${this._deleteSeries}>Confirm delete</button>
            <button class="action" @click=${() => (this._confirmDelete = false)}>Cancel</button>
          ` : html`
            <button class="action danger" @click=${() => (this._confirmDelete = true)}>🗑 Delete</button>
          `}
        </div>
      </div>
    `;
  }

  private _renderAddForm(s: Series) {
    return html`
      <div class="add-form">
        <div class="form-row">
          <label>Quality Profile</label>
          <select @change=${(e: Event) => this._profileId = Number((e.target as HTMLSelectElement).value)}>
            <option value="">Select…</option>
            ${this.qualityProfiles.map(p => html`<option value=${p.id}>${p.name}</option>`)}
          </select>
        </div>
        <div class="form-row">
          <label>Root Folder</label>
          <select @change=${(e: Event) => this._folder = (e.target as HTMLSelectElement).value}>
            <option value="">Select…</option>
            ${this.rootFolders.map(f => html`<option value=${f.path}>${f.path}</option>`)}
          </select>
        </div>
        <div class="form-row">
          <label>Monitor</label>
          <select @change=${(e: Event) => this._monitor = (e.target as HTMLSelectElement).value as MonitorScope}>
            ${MONITOR_SCOPES.map(m => html`<option value=${m.value} ?selected=${m.value === this._monitor}>${m.label}</option>`)}
          </select>
        </div>
        <div class="form-row">
          <label>Monitored</label>
          <input type="checkbox" ?checked=${this._monitored}
            @change=${(e: Event) => this._monitored = (e.target as HTMLInputElement).checked} />
        </div>
        ${this._addError ? html`<div class="add-error">${this._addError}</div>` : ''}
        <button
          class="action primary"
          ?disabled=${this._adding || !this._profileId || !this._folder}
          @click=${() => this._addSeries(s)}
        >${this._adding ? 'Adding…' : '+ Add to Sonarr'}</button>
      </div>
    `;
  }

  private _toggleSeason(season: Season) {
    this.dispatchEvent(new CustomEvent('toggle-monitored', {
      detail: { series: this.series, monitored: !season.monitored, seasonNumber: season.seasonNumber },
      bubbles: true, composed: true,
    }));
  }

  private _toggleSeries() {
    this.dispatchEvent(new CustomEvent('toggle-monitored', {
      detail: { series: this.series, monitored: !this.series!.monitored },
      bubbles: true, composed: true,
    }));
  }

  private _searchSeason(season: Season) {
    this.dispatchEvent(new CustomEvent('search-now', {
      detail: { series: this.series, seasonNumber: season.seasonNumber },
      bubbles: true, composed: true,
    }));
  }

  private _searchSeries() {
    this.dispatchEvent(new CustomEvent('search-now', {
      detail: { series: this.series },
      bubbles: true, composed: true,
    }));
  }

  private _deleteSeries() {
    this._confirmDelete = false;
    this.dispatchEvent(new CustomEvent('delete-series', {
      detail: this.series, bubbles: true, composed: true,
    }));
  }

  private _searchAgain() {
    this.dispatchEvent(new CustomEvent('search-again', {
      detail: this.series, bubbles: true, composed: true,
    }));
  }

  private _addSeries(s: Series) {
    if (!this._profileId || !this._folder) return;
    this._adding = true;
    this._addError = undefined;
    this.dispatchEvent(new CustomEvent('add-series', {
      detail: {
        series: s,
        qualityProfileId: this._profileId,
        rootFolder: this._folder,
        monitor: this._monitor,
        monitored: this._monitored,
      },
      bubbles: true, composed: true,
    }));
  }

  addComplete(error?: string) {
    this._adding = false;
    if (error) this._addError = error;
  }
}
```

> The `_searchAgain` method is dispatched by the dialog "search again" flow wired in Task 5. It is defined here so the component owns the event; if your linter flags it as unused at this step, that resolves once Task 5 wires `@search-again`.

- [ ] **Step 2: Verify build**

Run: `npm run build`
Expected: no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/series-detail.ts custom_components/sonarr_hacs/www/sonarr-hacs-card.js
git commit -m "feat: series detail panel with season rows and monitor-scope add form"
```

---

### Task 5: Card Editor

**Files:**
- Create: `src/editor.ts`

- [ ] **Step 1: Write src/editor.ts**

```typescript
import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { HomeAssistant } from './ha-types.js';
import type { CardConfig } from './types.js';

@customElement('sonarr-hacs-card-editor')
export class SonarrHacsCardEditor extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;

  private _config?: CardConfig;

  setConfig(config: CardConfig) {
    this._config = { ...config };
    this.requestUpdate();
  }

  static styles = css`
    .form { display: flex; flex-direction: column; gap: 12px; padding: 16px; }
    .field { display: flex; flex-direction: column; gap: 4px; }
    .field-row { display: flex; align-items: center; gap: 8px; }
    label { color: var(--secondary-text-color); font-size: 0.85rem; }
    input:not([type=checkbox]), select {
      background: var(--card-background-color, #1c1c1e);
      border: 1px solid var(--divider-color, rgba(255,255,255,0.12));
      border-radius: 6px; color: var(--primary-text-color);
      padding: 6px 10px; width: 100%; box-sizing: border-box;
    }
  `;

  render() {
    if (!this._config) return html``;
    const c = this._config;
    return html`
      <div class="form">
        <div class="field">
          <label>Entry ID (auto-filled; Settings → Devices & Services → Sonarr Card → ⋮ → Integration ID)</label>
          <input .value=${c.entry_id ?? ''} @change=${this._str('entry_id')} />
        </div>
        <div class="field">
          <label>Card Title (default: "Sonarr")</label>
          <input .value=${c.card_title ?? ''} @change=${this._str('card_title')} />
        </div>
        <div class="field">
          <label>Columns (2–8, default: 4)</label>
          <input type="number" min="2" max="8" .value=${String(c.columns ?? 4)}
            @change=${(e: Event) => this._fire({ columns: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="field">
          <label>Page Size (default: 25)</label>
          <input type="number" min="10" max="200" .value=${String(c.page_size ?? 25)}
            @change=${(e: Event) => this._fire({ page_size: Number((e.target as HTMLInputElement).value) })} />
        </div>
        <div class="field">
          <label>Default Sort</label>
          <select @change=${this._str('default_sort')}>
            ${(['added', 'title', 'year', 'status'] as const).map(s => html`
              <option value=${s} ?selected=${(c.default_sort ?? 'added') === s}>${s}</option>`)}
          </select>
        </div>
        <div class="field">
          <label>Default Filter</label>
          <select @change=${this._str('default_filter')}>
            ${(['all', 'available', 'missing', 'downloading', 'unmonitored'] as const).map(f => html`
              <option value=${f} ?selected=${(c.default_filter ?? 'all') === f}>${f}</option>`)}
          </select>
        </div>
        <div class="field">
          <label>Poster Border Radius px (default: 8)</label>
          <input type="number" min="0" max="24" .value=${String(c.poster_radius ?? 8)}
            @change=${(e: Event) => this._fire({ poster_radius: Number((e.target as HTMLInputElement).value) })} />
        </div>
        ${this._checkbox('Show Status Badges', 'show_status_badges')}
        ${this._checkbox('Show Filter Counts', 'show_filter_counts')}
        ${this._checkbox('Show Quality Profile', 'show_quality')}
        ${this._checkbox('Show Size & Episode Counts', 'show_file_info')}
        ${this._checkbox('Show Refresh Button', 'show_refresh_button')}
      </div>
    `;
  }

  private _checkbox(label: string, key: keyof CardConfig) {
    return html`
      <div class="field-row">
        <input type="checkbox" ?checked=${(this._config as any)[key] !== false}
          @change=${(e: Event) => this._fire({ [key]: (e.target as HTMLInputElement).checked } as Partial<CardConfig>)} />
        <label>${label}</label>
      </div>
    `;
  }

  private _str(key: keyof CardConfig) {
    return (e: Event) => this._fire({ [key]: (e.target as HTMLInputElement).value } as Partial<CardConfig>);
  }

  private _fire(partial: Partial<CardConfig>) {
    this._config = { ...this._config!, ...partial };
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config: this._config }, bubbles: true, composed: true,
    }));
    this.requestUpdate();
  }
}
```

- [ ] **Step 2: Verify build**

Run: `npm run build`
Expected: no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add src/editor.ts custom_components/sonarr_hacs/www/sonarr-hacs-card.js
git commit -m "feat: visual card editor with all config options"
```

---

### Task 6: Main Card

**Files:**
- Modify: `src/card.ts` (full implementation — replaces the Task 1 stub)

This wires everything together: header (search, add, refresh), filter chips with counts, inline poster grid with the expanding detail row, "View all" full-screen dialog, library-search → Sonarr-lookup fallthrough, and the 15s auto-refresh while anything is downloading.

- [ ] **Step 1: Replace src/card.ts in full**

```typescript
import { LitElement, html, css, nothing, PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import type { HomeAssistant } from './ha-types.js';
import type { CardConfig, Series, QualityProfile, RootFolder } from './types.js';
import {
  getSeries, searchSeries, getConfig,
  addSeries, deleteSeries, toggleMonitored, triggerSearch,
} from './sonarr-api.js';
import './editor.js';
import './components/filter-chips.js';
import './components/series-poster.js';
import './components/series-detail.js';
import type { SonarrSeriesDetail } from './components/series-detail.js';

const DOMAIN = 'sonarr_hacs';

@customElement('sonarr-hacs-card')
export class SonarrHacsCard extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;

  @state() private _config!: CardConfig;
  @state() private _series: Series[] = [];
  @state() private _filteredSeries: Series[] = [];
  @state() private _qualityProfiles: QualityProfile[] = [];
  @state() private _rootFolders: RootFolder[] = [];
  @state() private _selectedSeries?: Series;
  @state() private _dialogSelectedSeries?: Series;
  @state() private _dialogOpen = false;
  @state() private _addMode = false;
  @state() private _activeFilter = 'all';
  @state() private _searchTerm = '';
  @state() private _sonarrForced = false;
  @state() private _isSonarrView = false;
  @state() private _loading = false;
  @state() private _error?: string;

  @query('dialog') private _dialog?: HTMLDialogElement;

  private _debounceTimer?: ReturnType<typeof setTimeout>;
  private _queueTimer?: ReturnType<typeof setInterval>;
  private _initialised = false;
  private _searchGen = 0;

  static getConfigElement() {
    return document.createElement('sonarr-hacs-card-editor');
  }

  static async getStubConfig(hass: HomeAssistant): Promise<Partial<CardConfig>> {
    try {
      const entries = await hass.connection.sendMessagePromise<Array<{ entry_id: string; domain: string }>>({
        type: 'config_entries/get',
        domain: DOMAIN,
      });
      const match = entries.find(e => e.domain === DOMAIN);
      return { entry_id: match?.entry_id ?? '' };
    } catch {
      return { entry_id: '' };
    }
  }

  setConfig(config: CardConfig) {
    if (!config.entry_id) throw new Error('entry_id is required');
    this._config = {
      columns: 4,
      default_sort: 'added',
      default_filter: 'all',
      show_status_badges: true,
      poster_radius: 8,
      page_size: 25,
      show_quality: true,
      show_file_info: true,
      show_filter_counts: true,
      show_refresh_button: true,
      ...config,
    };
    this._activeFilter = this._config.default_filter ?? 'all';
  }

  protected updated(changed: PropertyValues): void {
    if (changed.has('hass') && this.hass && this._config && !this._initialised) {
      this._initialised = true;
      this._loadData();
    }
    if (changed.has('_dialogOpen' as keyof this) && this._dialogOpen) {
      this._dialog?.showModal();
    }
  }

  private get _pageSize(): number {
    return this._config?.page_size ?? 25;
  }

  private get _displaySeries(): Series[] {
    return this._pageSize > 0 ? this._filteredSeries.slice(0, this._pageSize) : this._filteredSeries;
  }

  private get _hasMore(): boolean {
    return this._pageSize > 0 && this._filteredSeries.length > this._pageSize;
  }

  private get _filterCounts(): Record<string, number> {
    const all = this._series;
    return {
      all: all.length,
      available: all.filter(s => s.monitored && (s.missingCount ?? 0) === 0).length,
      missing: all.filter(s => s.monitored && (s.missingCount ?? 0) > 0).length,
      unmonitored: all.filter(s => !s.monitored).length,
      downloading: all.filter(s => s.inQueue).length,
    };
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._queueTimer) { clearInterval(this._queueTimer); this._queueTimer = undefined; }
  }

  private async _loadData(preserveSelection = false): Promise<void> {
    const prevSelectedId = preserveSelection ? this._selectedSeries?.id : undefined;
    const prevDialogId = preserveSelection ? this._dialogSelectedSeries?.id : undefined;
    this._loading = !preserveSelection;
    this._error = undefined;
    try {
      const [series, cfg] = await Promise.all([
        getSeries(this.hass, this._config.entry_id, {
          filter: this._activeFilter !== 'all' ? this._activeFilter : undefined,
          sort: this._config.default_sort,
        }),
        getConfig(this.hass, this._config.entry_id),
      ]);
      this._series = series;
      this._qualityProfiles = cfg.quality_profiles;
      this._rootFolders = cfg.root_folders;
      if (!this._addMode && !this._isSonarrView) {
        this._filteredSeries = series;
        if (prevSelectedId != null) {
          this._selectedSeries = series.find(s => s.id === prevSelectedId) ?? this._selectedSeries;
        }
        if (prevDialogId != null) {
          this._dialogSelectedSeries = series.find(s => s.id === prevDialogId) ?? this._dialogSelectedSeries;
        }
      }
      const hasDownloading = series.some(s => s.inQueue);
      if (hasDownloading && !this._queueTimer) {
        this._queueTimer = setInterval(() => this._loadData(true), 15000);
      } else if (!hasDownloading && this._queueTimer) {
        clearInterval(this._queueTimer);
        this._queueTimer = undefined;
      }
    } catch (e) {
      this._error = `Could not connect to Sonarr: ${e}`;
    } finally {
      this._loading = false;
    }
  }

  private _onSearchInput(e: Event): void {
    this._searchTerm = (e.target as HTMLInputElement).value;
    this._searchGen++;
    clearTimeout(this._debounceTimer);

    if (this._addMode) {
      if (this._searchTerm) {
        this._debounceTimer = setTimeout(() => this._sonarrSearch(), 300);
      } else {
        this._filteredSeries = [];
      }
      return;
    }

    this._sonarrForced = false;
    this._isSonarrView = false;
    const term = this._searchTerm.toLowerCase();
    if (term) {
      this._filteredSeries = this._series.filter(
        s => s.title.toLowerCase().includes(term) || String(s.year).includes(term)
      );
      if (this._filteredSeries.length === 0) {
        this._debounceTimer = setTimeout(() => this._sonarrSearch(), 400);
      }
    } else {
      this._filteredSeries = this._series;
    }
  }

  private _forceSearchSonarr(): void {
    this._sonarrForced = true;
    this._searchGen++;
    clearTimeout(this._debounceTimer);
    this._sonarrSearch();
  }

  private async _sonarrSearch(): Promise<void> {
    if (!this._searchTerm) return;
    const gen = this._searchGen;
    try {
      const results = await searchSeries(this.hass, this._config.entry_id, this._searchTerm);
      if (this._searchGen === gen) {
        this._filteredSeries = results;
        this._isSonarrView = true;
      }
    } catch (_e) {
      // leave empty
    }
  }

  private _enterAddMode(): void {
    this._addMode = true;
    this._searchTerm = '';
    this._filteredSeries = [];
    this._selectedSeries = undefined;
    this.updateComplete.then(() => {
      this.shadowRoot?.querySelector<HTMLInputElement>('.search')?.focus();
    });
  }

  private _exitAddMode(): void {
    this._addMode = false;
    this._isSonarrView = false;
    this._searchTerm = '';
    this._selectedSeries = undefined;
    this._filteredSeries = this._series;
  }

  private async _onFilterChange(key: string): Promise<void> {
    this._activeFilter = key;
    this._selectedSeries = undefined;
    this._dialogSelectedSeries = undefined;
    this._isSonarrView = false;
    if (this._addMode) this._exitAddMode();
    try {
      this._series = await getSeries(this.hass, this._config.entry_id, {
        filter: key !== 'all' ? key : undefined,
        sort: this._config.default_sort,
      });
      this._filteredSeries = this._series;
    } catch (e) {
      this._error = String(e);
    }
  }

  private _onPosterClick(series: Series): void {
    this._selectedSeries = this._selectedSeries?.id === series.id ? undefined : series;
  }

  private _onDialogPosterClick(series: Series): void {
    this._dialogSelectedSeries = this._dialogSelectedSeries?.id === series.id ? undefined : series;
  }

  private async _onAddSeries(
    series: Series, qualityProfileId: number, rootFolder: string, monitor: string, monitored: boolean
  ): Promise<string | undefined> {
    try {
      await addSeries(this.hass, this._config.entry_id, series, qualityProfileId, rootFolder, monitor as any, monitored);
      this._selectedSeries = undefined;
      this._dialogSelectedSeries = undefined;
      if (this._addMode) this._exitAddMode();
      await this._loadData();
      return undefined;
    } catch (e) {
      return String(e);
    }
  }

  private async _onDeleteSeries(series: Series): Promise<void> {
    try {
      await deleteSeries(this.hass, this._config.entry_id, series.id);
      this._selectedSeries = undefined;
      this._dialogSelectedSeries = undefined;
      await this._loadData();
    } catch (e) {
      this._error = `Delete failed: ${e}`;
    }
  }

  private async _onToggleMonitored(e: CustomEvent): Promise<void> {
    const { series, monitored, seasonNumber } = e.detail as { series: Series; monitored: boolean; seasonNumber?: number };
    try {
      await toggleMonitored(this.hass, this._config.entry_id, series.id, monitored, seasonNumber);
      await this._loadData(true);
      if (this._selectedSeries?.id === series.id) {
        this._selectedSeries = this._filteredSeries.find(s => s.id === series.id) ?? this._selectedSeries;
      }
      if (this._dialogSelectedSeries?.id === series.id) {
        this._dialogSelectedSeries = this._filteredSeries.find(s => s.id === series.id) ?? this._dialogSelectedSeries;
      }
    } catch (err) {
      this._error = `Could not update monitored: ${err}`;
    }
  }

  private async _onSearchNow(e: CustomEvent): Promise<void> {
    const { series, seasonNumber } = e.detail as { series: Series; seasonNumber?: number };
    try {
      await triggerSearch(this.hass, this._config.entry_id, series.id, seasonNumber);
    } catch (err) {
      this._error = `Search failed: ${err}`;
    }
  }

  private async _onAddSeriesEvent(e: CustomEvent): Promise<void> {
    const { series, qualityProfileId, rootFolder, monitor, monitored } = e.detail;
    const panel = e.target as SonarrSeriesDetail;
    const err = await this._onAddSeries(series, qualityProfileId, rootFolder, monitor, monitored);
    panel.addComplete(err);
  }

  private async _onDeleteSeriesEvent(e: CustomEvent): Promise<void> {
    await this._onDeleteSeries(e.detail as Series);
  }

  private _onDialogSearchAgain(e: CustomEvent): void {
    this._dialogSelectedSeries = undefined;
    this._sonarrForced = false;
    const s = e.detail as Series;
    this._searchTerm = s.title;
    const term = s.title.toLowerCase();
    this._filteredSeries = this._series.filter(sv => sv.title.toLowerCase().includes(term));
    if (this._filteredSeries.length === 0) {
      setTimeout(() => this._sonarrSearch(), 400);
    }
  }

  private _openDialog(): void {
    this._dialogOpen = true;
  }

  private _onDialogClose(): void {
    this._dialogOpen = false;
    this._dialogSelectedSeries = undefined;
  }

  private _renderGrid(
    series: Series[],
    selectedSeries: Series | undefined,
    onPosterClick: (s: Series) => void,
    onAdd: (e: CustomEvent) => void,
    onDelete: (e: CustomEvent) => void,
    onToggleMonitored: (e: CustomEvent) => void,
    onSearchNow: (e: CustomEvent) => void,
    onSearchAgain?: (e: CustomEvent) => void,
  ) {
    if (!series.length) {
      return html`<div class="empty">${this._addMode && this._searchTerm ? 'No results on Sonarr' : 'No series found'}</div>`;
    }

    const cols = this._config?.columns ?? 4;
    const selectedIdx = selectedSeries != null
      ? series.findIndex(s => s.id === selectedSeries.id)
      : -1;
    const rowEndIdx = selectedIdx >= 0
      ? Math.min(Math.floor(selectedIdx / cols) * cols + cols - 1, series.length - 1)
      : -1;

    return html`
      <div class="grid" style="grid-template-columns:repeat(${cols},1fr)">
        ${series.map((item, idx) => html`
          <sonarr-series-poster
            .series=${item}
            ?selected=${item.id === selectedSeries?.id}
            ?showBadge=${this._config?.show_status_badges !== false}
            .radius=${this._config?.poster_radius ?? 8}
            @poster-click=${() => onPosterClick(item)}
          ></sonarr-series-poster>
          ${idx === rowEndIdx ? html`
            <div class="inline-detail">
              <sonarr-series-detail
                open
                .series=${selectedSeries}
                .qualityProfiles=${this._qualityProfiles}
                .rootFolders=${this._rootFolders}
                .showQuality=${this._config?.show_quality !== false}
                .showFileInfo=${this._config?.show_file_info !== false}
                @add-series=${onAdd}
                @delete-series=${onDelete}
                @toggle-monitored=${onToggleMonitored}
                @search-now=${onSearchNow}
                @search-again=${onSearchAgain ?? (() => {})}
              ></sonarr-series-detail>
            </div>
          ` : nothing}
        `)}
      </div>
    `;
  }

  static styles = css`
    :host {
      display: block;
      background: var(--card-background-color);
      border-radius: 12px;
      font-family: var(--paper-font-body1_-_font-family, sans-serif);
      overflow: hidden;
    }
    .header {
      align-items: center;
      background: rgba(255, 255, 255, 0.03);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      display: flex;
      gap: 8px;
      padding: 12px 16px;
    }
    .title {
      color: var(--primary-text-color);
      font-size: 1.05rem;
      font-weight: 600;
      letter-spacing: 0.01em;
      white-space: nowrap;
    }
    .search {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: var(--primary-text-color);
      flex: 1;
      font-size: 0.88rem;
      outline: none;
      padding: 7px 13px;
      transition: border-color 0.15s;
    }
    .search::placeholder { color: var(--secondary-text-color); opacity: 0.7; }
    .search:focus { border-color: var(--primary-color); }
    .icon-btn {
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 8px;
      color: var(--primary-text-color);
      cursor: pointer;
      flex-shrink: 0;
      font-size: 1rem;
      line-height: 1;
      padding: 6px 10px;
      transition: background 0.15s;
      white-space: nowrap;
    }
    .icon-btn:hover { background: rgba(255, 255, 255, 0.14); }
    .icon-btn.add-btn {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .icon-btn.add-btn:hover { filter: brightness(1.1); }
    .state-msg { color: var(--secondary-text-color); padding: 40px 24px; text-align: center; }
    .error-msg { color: var(--error-color, #f44336); }
    .retry {
      background: rgba(255,255,255,0.07);
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 8px;
      color: var(--primary-text-color);
      cursor: pointer;
      display: inline-block;
      margin-top: 10px;
      padding: 6px 16px;
      transition: background 0.15s;
    }
    .retry:hover { background: rgba(255,255,255,0.12); }
    .grid { display: grid; gap: 8px; padding: 8px; }
    .empty { color: var(--secondary-text-color); padding: 32px; text-align: center; }
    .inline-detail { animation: slideDown 0.2s ease-out; grid-column: 1 / -1; }
    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .view-all {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 10px;
      box-sizing: border-box;
      color: var(--primary-color);
      cursor: pointer;
      display: block;
      font-size: 0.88rem;
      margin: 0 8px 12px;
      padding: 10px;
      text-align: center;
      transition: background 0.15s;
      width: calc(100% - 16px);
    }
    .view-all:hover { background: rgba(255, 255, 255, 0.09); }
    dialog {
      background: var(--card-background-color, #1c1c1e);
      border: none;
      box-sizing: border-box;
      height: 100dvh;
      inset: 0;
      margin: 0;
      max-height: 100%;
      max-width: 100%;
      overflow-y: auto;
      padding: 0;
      position: fixed;
      width: 100%;
    }
    dialog::backdrop { background: rgba(0, 0, 0, 0.6); }
    .dialog-header {
      align-items: center;
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      background: rgba(255, 255, 255, 0.03);
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      display: flex;
      gap: 8px;
      padding: 12px 16px;
      position: sticky;
      top: 0;
      z-index: 1;
    }
  `;

  render() {
    if (!this._config) return html``;
    const title = this._config.card_title ?? 'Sonarr';
    const showCounts = this._config.show_filter_counts !== false;
    return html`
      <div class="header">
        ${this._addMode ? html`
          <button class="icon-btn" @click=${this._exitAddMode}>← Back</button>
          <input class="search" type="search" placeholder="Search Sonarr to add a series…"
            .value=${this._searchTerm} @input=${this._onSearchInput} />
        ` : html`
          <span class="title">${title}</span>
          <input class="search" type="search" placeholder="Search library…"
            .value=${this._searchTerm} @input=${this._onSearchInput} />
          <button class="icon-btn add-btn" @click=${this._enterAddMode}>+ Add</button>
          ${this._config.show_refresh_button !== false ? html`
            <button class="icon-btn" @click=${() => this._loadData()} title="Refresh">↻</button>
          ` : nothing}
        `}
      </div>

      ${!this._addMode ? html`
        <sonarr-filter-chips
          .activeFilter=${this._activeFilter}
          .counts=${showCounts ? this._filterCounts : undefined}
          @filter-change=${(e: CustomEvent<string>) => this._onFilterChange(e.detail)}
        ></sonarr-filter-chips>
      ` : nothing}

      ${this._loading ? html`<div class="state-msg">Loading…</div>` : ''}

      ${this._error ? html`
        <div class="state-msg error-msg">
          ${this._error}<br/>
          <button class="retry" @click=${() => { this._error = undefined; this._loadData(); }}>Retry</button>
        </div>
      ` : ''}

      ${!this._loading && !this._error ? html`
        ${this._addMode && !this._searchTerm ? html`
          <div class="state-msg">Type a series name to search Sonarr</div>
        ` : this._renderGrid(
          this._addMode ? this._filteredSeries : this._displaySeries,
          this._selectedSeries,
          s => this._onPosterClick(s),
          this._onAddSeriesEvent,
          this._onDeleteSeriesEvent,
          this._onToggleMonitored,
          this._onSearchNow,
        )}
        ${!this._addMode && this._hasMore ? html`
          <button class="view-all" @click=${this._openDialog}>
            View all ${this._filteredSeries.length} series →
          </button>
        ` : ''}
        ${!this._addMode && this._searchTerm && this._filteredSeries.length > 0 && !this._sonarrForced ? html`
          <div style="padding:4px 16px 8px;text-align:right">
            <a style="color:var(--primary-color);font-size:.82rem;opacity:.85;text-decoration:none"
              href="#" @click=${(e: Event) => { e.preventDefault(); this._forceSearchSonarr(); }}
            >Search Sonarr →</a>
          </div>
        ` : ''}
      ` : ''}

      <dialog @close=${this._onDialogClose}>
        ${this._dialogOpen ? html`
          <div class="dialog-header">
            <span class="title">${title}</span>
            <input class="search" type="search" placeholder="Search library…"
              .value=${this._searchTerm} @input=${this._onSearchInput} />
            <button class="icon-btn" @click=${() => this._dialog?.close()}>✕</button>
          </div>
          <sonarr-filter-chips
            .activeFilter=${this._activeFilter}
            .counts=${showCounts ? this._filterCounts : undefined}
            @filter-change=${(e: CustomEvent<string>) => this._onFilterChange(e.detail)}
          ></sonarr-filter-chips>
          ${this._renderGrid(
            this._filteredSeries,
            this._dialogSelectedSeries,
            s => this._onDialogPosterClick(s),
            this._onAddSeriesEvent,
            this._onDeleteSeriesEvent,
            this._onToggleMonitored,
            this._onSearchNow,
            this._onDialogSearchAgain,
          )}
          ${this._searchTerm && this._filteredSeries.length > 0 && !this._sonarrForced ? html`
            <div style="padding:4px 16px 8px;text-align:right">
              <a style="color:var(--primary-color);font-size:.82rem;opacity:.85;text-decoration:none"
                href="#" @click=${(e: Event) => { e.preventDefault(); this._forceSearchSonarr(); }}
              >Search Sonarr →</a>
            </div>
          ` : ''}
        ` : ''}
      </dialog>
    `;
  }
}

(window as any).customCards = (window as any).customCards || [];
(window as any).customCards.push({
  type: 'sonarr-hacs-card',
  name: 'Sonarr Card',
  description: 'Browse and manage your Sonarr series library',
  preview: false,
  documentationURL: 'https://github.com/YOUR_USERNAME/sonarr-card',
});
```

- [ ] **Step 2: Verify build**

Run: `npm run build`
Expected: no TypeScript errors. Output `sonarr-hacs-card.js` regenerated.

- [ ] **Step 3: Commit**

```bash
git add src/card.ts custom_components/sonarr_hacs/www/sonarr-hacs-card.js
git commit -m "feat: main Sonarr card with grid, inline season detail, search, and dialog"
```

---

### Task 7: README

**Files:**
- Create: `README.md`

`hacs.json` sets `render_readme: true` — HACS shows this on the store page. Mirror `/home/devin/projects/radarr-hacs/README.md` structure, with series/season wording.

- [ ] **Step 1: Create README.md**

```markdown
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
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README for HACS store page"
```

---

## Self-Review

### Spec coverage

| Spec requirement | Covered by |
|---|---|
| Poster grid identical to Radarr (columns, radius, badges, page_size, view-all dialog) | Tasks 3, 6 |
| Filter chips with counts (5 tabs incl. unmonitored) | Tasks 3, 6 |
| Inline detail panel expanding in the grid row | Task 6 `_renderGrid` |
| Season rows: per-season monitor toggle, progress, search | Task 4 |
| Series-level actions: monitor, search all, two-step delete | Task 4 |
| Add form with quality profile + root folder + **monitor scope** + monitored | Task 4 `_renderAddForm` |
| Library search → Sonarr lookup fallthrough (debounce + gen guard) | Task 6 |
| 15s auto-refresh while downloading | Task 6 `_loadData` |
| `inLibrary` flagging on lookup results | Task 2 `searchSeries` |
| Config options incl. repurposed `show_file_info` (size + episode counts) | Tasks 4, 5, 6 |
| Visual editor (`getConfigElement`) | Task 5 |
| Entry auto-detect via `config_entries/get` | Task 6 `getStubConfig` |
| `customCards` registration | Tasks 1, 6 |
| Compiled output committed in `www/` | every task |
| Glassmorphism via HA CSS variables | Tasks 3, 4, 6 |

### Placeholder scan
No TBDs. `YOUR_USERNAME` appears in the `documentationURL` (Task 6) and README install link (Task 7) — replace before publication; neither affects the build.

### Type / name consistency
- Element tags: `sonarr-hacs-card`, `sonarr-hacs-card-editor`, `sonarr-filter-chips`, `sonarr-series-poster`, `sonarr-series-detail` — defined once each, referenced consistently in `card.ts`. ✓
- `Series`/`Season`/`MonitorScope`/`CardConfig` defined in Task 2 `types.ts`, imported everywhere. ✓
- API wrappers `getSeries`, `searchSeries`, `getConfig`, `addSeries`, `deleteSeries`, `toggleMonitored`, `triggerSearch` defined in Task 2, imported in Task 6. ✓
- Event contracts: `series-detail.ts` (Task 4) dispatches `toggle-monitored {series,monitored,seasonNumber?}`, `search-now {series,seasonNumber?}`, `delete-series series`, `add-series {series,qualityProfileId,rootFolder,monitor,monitored}`, `search-again series`; `card.ts` (Task 6) handlers read exactly those shapes. ✓
- `addComplete(error?)` defined on `SonarrSeriesDetail` (Task 4), called in `_onAddSeriesEvent` (Task 6). ✓
- Backend field names consumed by frontend (`series`, `inQueue`, `missingCount`, `queueItem`, `results`, `quality_profiles`, `root_folders`) match Plan 1 Task 6 output. ✓
```
