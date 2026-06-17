# Sonarr Card — sync beta improvements from radarr-card

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Date:** 2026-06-16
**Status:** Ready to execute
**Source of truth:** `/home/devin/projects/radarr-card` (Radarr Card v0.1.3 / card v15)
**Target:** `/home/devin/projects/sonarr-card` (Sonarr Card v0.1.0 / card v1)

## Context

`sonarr-card` is a Sonarr/TV-series port of `radarr-card`. It was ported from an
**earlier** state of radarr (post-"TMDB fallthrough preservation", pre-"Material
appearance"). Radarr has since gained three buckets of improvements:

- **A. Bug fixes** — backend DELETE 404 idempotency, backend empty/non-JSON 200
  tolerance, frontend always-refresh-after-delete, frontend "show badges" toggle
  property-binding fix.
- **B. Material You / Glass Appearance system** — a CSS design-token layer with a
  user-selectable `appearance` (`glass` | `material`) that auto-switches
  light/dark from `hass.themes.darkMode`.
- **C. README + screenshots** — HACS badge, Buy Me a Coffee badge, Appearance
  gallery, `docs/images/` with an image guide.

This plan ports each item, adapted for Sonarr's domain (`sonarr_hacs`), element
names (`sonarr-hacs-card`, `sonarr-filter-chips`, `sonarr-series-poster`,
`sonarr-series-detail`), and data model (`Series`/`Season`, `tvdbId`,
`missingCount`, per-season rows, `MonitorScope`).

### Domain / naming mapping (apply everywhere)

| Radarr | Sonarr |
|--------|--------|
| `radarr_hacs` | `sonarr_hacs` |
| `radarr-hacs-card` | `sonarr-hacs-card` |
| `radarr-filter-chips` | `sonarr-filter-chips` |
| `radarr-movie-poster` | `sonarr-series-poster` |
| `radarr-movie-detail` | `sonarr-series-detail` |
| `Movie` / `movie` | `Series` / `series` |
| `tmdbId` | `tvdbId` |
| TMDB | Sonarr lookup |
| `_tmdbForced` / `_isTmdbView` | `_sonarrForced` / `_isSonarrView` (already present) |
| element prefix `--rc-` | **keep `--rc-`** (token names are private CSS vars; no need to rename — keeps the diff small and the spec readable) |

> **Token prefix decision:** Keep the radarr `--rc-` token names verbatim. They
> are internal CSS custom properties scoped to the card's shadow tree; renaming to
> `--sc-` adds churn with zero functional benefit and risks a missed reference.
> The port reproduces the radarr token CSS unchanged except for element selectors.

### Already-present in sonarr (DO NOT re-port — skip)

These radarr improvements were already ported and exist in sonarr-card today:

1. **TMDB/Sonarr search fallthrough preservation during background refresh**
   (radarr commit `6bd01cb`). Sonarr already has `_isSonarrView` state and the
   `!this._addMode && !this._isSonarrView` guard in `_loadData`
   (`src/card.ts:133`). ✅ Done.
2. **`toggle_monitored` preserves selection on refresh** — sonarr already calls
   `_loadData(true)` in `_onToggleMonitored` (`src/card.ts:279`). Radarr still
   calls plain `_loadData()`. Sonarr is actually *ahead* here; leave as-is.
3. **Backend `_request` returns `None` for 204** — present in both (sonarr just
   lacks the additional non-JSON 200 tolerance; see Task A2).

---

# Section A — Bug fixes

Four discrete fixes. All are small. Two are Python backend, two are TypeScript
frontend. None are blocked by Section B.

## A1. Treat DELETE 404 as success (backend)

**Source:** radarr commit `ee7a280`, `custom_components/radarr_hacs/api.py`.

Radarr final state (`RadarrApi.delete_movie`):

```python
async def delete_movie(self, movie_id: int, delete_files: bool = False) -> None:
    params = {"deleteFiles": "true"} if delete_files else None
    try:
        await self._request("DELETE", f"/movie/{movie_id}", params=params)
    except aiohttp.ClientResponseError as err:
        # A 404 means the movie is already gone — the desired end state.
        # Treat deletion as idempotent so the card reports success and refreshes.
        if err.status != 404:
            raise
```

**Sonarr current state** (`custom_components/sonarr_hacs/api.py:32`):

```python
async def delete_series(self, series_id: int, delete_files: bool = False) -> None:
    params = {"deleteFiles": "true"} if delete_files else None
    await self._request("DELETE", f"/series/{series_id}", params=params)
```

**Sonarr target:**

```python
async def delete_series(self, series_id: int, delete_files: bool = False) -> None:
    params = {"deleteFiles": "true"} if delete_files else None
    try:
        await self._request("DELETE", f"/series/{series_id}", params=params)
    except aiohttp.ClientResponseError as err:
        # A 404 means the series is already gone — the desired end state.
        # Treat deletion as idempotent so the card reports success and refreshes.
        if err.status != 404:
            raise
```

(`aiohttp` is already imported at the top of `api.py`.) **Status: needs port.**

## A2. Tolerate empty / non-JSON 200 responses (backend)

**Source:** radarr commit `d9562ca`, `custom_components/radarr_hacs/api.py`,
`RadarrApi._request`.

Radarr final state:

```python
async def _request(self, method: str, endpoint: str, **kwargs):
    url = f"{self._base}{endpoint}"
    async with self._session.request(
        method, url, headers=self._headers, **kwargs
    ) as resp:
        resp.raise_for_status()
        if resp.status == 204:
            return None
        try:
            return await resp.json()
        except aiohttp.ContentTypeError:
            # Some endpoints (e.g. DELETE) return 200 with an empty or
            # non-JSON body — nothing to decode.
            return None
```

**Sonarr current state** (`custom_components/sonarr_hacs/api.py:12`):

```python
async def _request(self, method: str, endpoint: str, **kwargs):
    url = f"{self._base}{endpoint}"
    async with self._session.request(
        method, url, headers=self._headers, **kwargs
    ) as resp:
        resp.raise_for_status()
        if resp.status != 204:
            return await resp.json()
        return None
```

**Sonarr target:** replace the `if resp.status != 204:` block with the
status==204 / try-json / except-ContentTypeError structure above (identical to
radarr — no Sonarr-specific change). **Status: needs port.**

> Note: sonarr's `get_queue` does `data.get("records", []) if data else []`, so
> it already tolerates a `None` return. Good — no change needed there.

## A3. Always refresh the grid after delete (frontend)

**Source:** radarr commit `ee7a280`, `src/card.ts` `_onDeleteMovie`.

Radarr final state (`src/card.ts:272`):

```ts
private async _onDeleteMovie(movie: Movie): Promise<void> {
  try {
    await deleteMovie(this.hass, this._config.entry_id, movie.id);
    this._selectedMovie = undefined;
    this._dialogSelectedMovie = undefined;
  } catch (e) {
    this._error = `Delete failed: ${e}`;
  } finally {
    // Always refresh so the grid reflects reality immediately, even if the
    // delete reported an error (e.g. the movie was already gone).
    await this._loadData();
  }
}
```

**Sonarr current state** (`src/card.ts:264`) — refresh is inside `try`, so a
thrown delete skips the refresh:

```ts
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
```

**Sonarr target** — move the refresh into a `finally`:

```ts
private async _onDeleteSeries(series: Series): Promise<void> {
  try {
    await deleteSeries(this.hass, this._config.entry_id, series.id);
    this._selectedSeries = undefined;
    this._dialogSelectedSeries = undefined;
  } catch (e) {
    this._error = `Delete failed: ${e}`;
  } finally {
    // Always refresh so the grid reflects reality immediately, even if the
    // delete reported an error (e.g. the series was already gone).
    await this._loadData();
  }
}
```

**Status: needs port.**

## A4. Honor "Show status badges" toggle via property binding (frontend)

**Source:** radarr commit `11c4531`, `src/card.ts` `_renderGrid`.

Radarr binds the poster's `showBadge` as a **property** (`.showBadge=`), not a
boolean attribute (`?showBadge=`):

```ts
<radarr-movie-poster
  .movie=${movie}
  ?selected=${movie.id === selectedMovie?.id}
  .showBadge=${this._config?.show_status_badges !== false}
  .radius=${this._config?.poster_radius ?? 8}
  @poster-click=${() => onPosterClick(movie)}
></radarr-movie-poster>
```

**Why:** the component declares `@property({ type: Boolean }) showBadge = true`.
With attribute binding `?showBadge=false`, Lit *removes* the attribute, but the
component's default property value stays `true`, and a re-render with the same
falsy value doesn't reliably reflect — so badges keep showing even when the user
disables them. Property binding (`.showBadge=`) sets the field directly and is
correct for the (camelCase) property name.

**Sonarr current state** (`src/card.ts:360`) — uses the buggy attribute binding:

```ts
<sonarr-series-poster
  .series=${item}
  ?selected=${item.id === selectedSeries?.id}
  ?showBadge=${this._config?.show_status_badges !== false}
  .radius=${this._config?.poster_radius ?? 8}
  @poster-click=${() => onPosterClick(item)}
></sonarr-series-poster>
```

**Sonarr target** — change `?showBadge=` to `.showBadge=`:

```ts
  .showBadge=${this._config?.show_status_badges !== false}
```

**Status: needs port.** (Single-character-class change: `?` → `.`.)

---

# Section B — Material You / Glass Appearance system

This is the largest bucket. It is a **CSS design-token layer**: `card.ts` sets
`data-appearance` (`glass`|`material`) and `data-dark` on its `:host`, and CSS
keyed on those attributes defines three token sets (Glass, Material light,
Material dark). All shadow-DOM components consume `var(--rc-…)` tokens instead of
hardcoded `rgba()`; CSS custom properties inherit across shadow boundaries, so
children need no per-appearance logic.

### What the feature does (from the radarr spec/plan)

1. **Config option:** `appearance?: 'glass' | 'material'`, default `'glass'`
   (existing users unchanged on upgrade).
2. **Host mode reflection:** in `updated()`, set
   `data-appearance` = config value and toggle `data-dark` from
   `hass.themes.darkMode`.
3. **Hardened dark detection:** radarr's final `card.ts` falls back to the OS
   preference when HA's `darkMode` is unset:
   `this.hass?.themes?.darkMode ?? window.matchMedia('(prefers-color-scheme: dark)').matches`.
4. **Token layer:** 13 tokens (`--rc-surface`, `--rc-surface-container`,
   `--rc-accent`, `--rc-accent-container`, `--rc-on-accent`, `--rc-outline`,
   `--rc-text`, `--rc-text-secondary`, `--rc-radius`, `--rc-control-radius`,
   `--rc-chip-radius`, `--rc-chip-bg`, `--rc-chip-check`). Glass derives overlays
   from `--rc-text` via `color-mix` (mode-aware; fixes Glass being invisible on
   light themes). Material light/dark derive neutral MD3 surfaces from
   `--primary-color` via `color-mix`. `--rc-chip-check` carries the MD3
   leading-checkmark structurally.

### ⚠️ Sonarr-specific prerequisite: render through `<ha-card>`

**This is the single biggest divergence.** Radarr renders its content inside
`<ha-card>` (commit history pre-appearance), so the token system targets
`ha-card`. **Sonarr-card does NOT** — sonarr paints its own background on
`:host` and has no `<ha-card>` wrapper:

```ts
/* sonarr current :host */
:host {
  display: block;
  background: var(--card-background-color);
  border-radius: 12px;
  font-family: var(--paper-font-body1_-_font-family, sans-serif);
  overflow: hidden;
}
```

and `render()` returns `<div class="header">…` directly with no `<ha-card>` and
no closing `</ha-card>` (the `<dialog>` is a sibling at the top level).

**Decision (do this first, in Task B2):** wrap sonarr's card body in `<ha-card>`
to match radarr, so the Material `:host([data-appearance="material"]) ha-card`
rules and the theme-adaptive Glass surface work identically. Concretely:

- Remove `background`, `border-radius`, `overflow: hidden` from sonarr's `:host`
  (the token CSS moves them onto `ha-card`).
- In `render()`, open `<ha-card>` immediately before `<div class="header">` and
  close `</ha-card>` after the last in-card block (before `<dialog>`), exactly as
  radarr does (`src/card.ts:583` open, `:653` close).

If wrapping in `<ha-card>` proves too invasive in one pass, the fallback is to
target `:host` instead of `ha-card` in the Material surface rule
(`:host([data-appearance="material"]) { background: var(--rc-surface); … }`) and
keep Glass painting `--rc-surface` on `:host`. **Prefer the `<ha-card>` wrap** —
it is what makes Glass match Mushroom/theme cards and is the spec's intent.

### B0. `ha-types.ts` — add `themes.darkMode`

**Source:** radarr `src/ha-types.ts:12`. **Sonarr:** add the same line.

```ts
  language: string;
  themes?: { darkMode?: boolean };
```

**Status: needs port** (sonarr's `ha-types.ts` lacks `themes`).

### B1. `types.ts` — add `appearance`

**Source:** radarr `src/types.ts:61`. **Sonarr:** add to `interface CardConfig`
after `show_refresh_button?: boolean;`:

```ts
  appearance?: 'glass' | 'material';
```

**Status: needs port.**

### B2. `card.ts` — host reflection + hardened dark detection + token CSS + `<ha-card>` wrap

**Source:** radarr `src/card.ts` (`updated()` at :79, the full `static styles`
token block at :397, the version banner at :704, and the `<ha-card>` wrapping in
`render()`).

**B2a — `updated()` reflection + hardened dark detection.** Sonarr current
(`src/card.ts:79`):

```ts
protected updated(changed: PropertyValues): void {
  if (changed.has('hass') && this.hass && this._config && !this._initialised) {
    this._initialised = true;
    this._loadData();
  }
  if (changed.has('_dialogOpen' as keyof this) && this._dialogOpen) {
    this._dialog?.showModal();
  }
}
```

Sonarr target (prepend the reflection block, verbatim from radarr):

```ts
protected updated(changed: PropertyValues): void {
  if (changed.has('hass') || changed.has('_config')) {
    this.setAttribute('data-appearance', this._config?.appearance ?? 'glass');
    // Prefer HA's resolved dark mode; fall back to the OS preference when it
    // isn't set (plain non-moded themes don't always populate darkMode).
    const dark = this.hass?.themes?.darkMode
      ?? window.matchMedia('(prefers-color-scheme: dark)').matches;
    this.toggleAttribute('data-dark', !!dark);
  }
  if (changed.has('hass') && this.hass && this._config && !this._initialised) {
    this._initialised = true;
    this._loadData();
  }
  if (changed.has('_dialogOpen' as keyof this) && this._dialogOpen) {
    this._dialog?.showModal();
  }
}
```

**B2b — replace the whole `static styles` block.** This is the **token layer —
the core of the theming**. Paste the radarr token block verbatim (token names
unchanged). Below is the complete target `static styles` for sonarr — it is the
radarr block with sonarr's existing extra rules folded in (sonarr has no
`.icon-btn.add-btn` differences; the inline-detail/keyframes/view-all/dialog
rules are identical structure). Replace sonarr `src/card.ts:386-509` entirely:

```ts
static styles = css`
  :host {
    display: block;
    font-family: var(--paper-font-body1_-_font-family, sans-serif);
    /* ---- Glass tokens (default appearance, theme-adaptive) ---- */
    --rc-text: var(--primary-text-color);
    --rc-text-secondary: var(--secondary-text-color);
    --rc-surface: var(--ha-card-background, var(--card-background-color));
    /* derives from --rc-text (defined above) so overlays adapt to light/dark */
    --rc-surface-container: color-mix(in srgb, var(--rc-text) 8%, transparent);
    --rc-outline: var(--divider-color, color-mix(in srgb, var(--rc-text) 12%, transparent));
    --rc-accent: var(--primary-color);
    --rc-accent-container: var(--primary-color);
    --rc-on-accent: var(--text-primary-color, #fff);
    --rc-radius: var(--ha-card-border-radius, 12px);
    --rc-control-radius: 8px;
    --rc-chip-radius: 20px;
    --rc-chip-bg: var(--rc-surface-container);
    --rc-chip-check: "";
  }
  /* ---- Material You — light scheme ---- */
  :host([data-appearance="material"]) {
    --rc-text: #1c1b1a;
    --rc-text-secondary: #5f5b55;
    --rc-surface: color-mix(in srgb, var(--primary-color) 5%, #ffffff);
    --rc-surface-container: color-mix(in srgb, var(--primary-color) 8%, #ffffff);
    --rc-outline: color-mix(in srgb, var(--primary-color) 15%, #b5ada5);
    --rc-accent: var(--primary-color);
    --rc-accent-container: color-mix(in srgb, var(--primary-color) 22%, #ffffff);
    --rc-on-accent: color-mix(in srgb, var(--primary-color) 75%, #000000);
    --rc-radius: 24px;
    --rc-control-radius: 20px;
    --rc-chip-radius: 8px;
    --rc-chip-bg: transparent;
    --rc-chip-check: "✓ ";
  }
  /* ---- Material You — dark scheme overrides ---- */
  :host([data-appearance="material"][data-dark]) {
    --rc-accent: var(--primary-color);
    --rc-text: #ece5df;
    --rc-text-secondary: #cbc3bb;
    --rc-surface: color-mix(in srgb, var(--primary-color) 6%, #1a1715);
    --rc-surface-container: color-mix(in srgb, var(--primary-color) 10%, #262220);
    --rc-outline: color-mix(in srgb, var(--primary-color) 15%, #4a443d);
    --rc-accent-container: color-mix(in srgb, var(--primary-color) 30%, #000000);
    --rc-on-accent: color-mix(in srgb, var(--primary-color) 60%, #ffffff);
  }
  ha-card {
    overflow: hidden;
    padding: 0;
  }
  /* Material paints its own solid surface; Glass keeps the theme ha-card surface */
  :host([data-appearance="material"]) ha-card {
    background: var(--rc-surface);
    border-radius: var(--rc-radius);
    color: var(--rc-text);
  }
  .header {
    align-items: center;
    background: transparent;
    border-bottom: 1px solid var(--rc-outline);
    display: flex;
    gap: 8px;
    padding: 12px 16px;
  }
  .title {
    color: var(--rc-text);
    font-size: 1.05rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    white-space: nowrap;
  }
  .search {
    background: var(--rc-surface-container);
    border: 1px solid var(--rc-outline);
    border-radius: var(--rc-control-radius);
    color: var(--rc-text);
    flex: 1;
    font-size: 0.88rem;
    outline: none;
    padding: 7px 13px;
    transition: border-color 0.15s;
  }
  .search::placeholder { color: var(--rc-text-secondary); opacity: 0.7; }
  .search:focus { border-color: var(--rc-accent); }
  .icon-btn {
    background: var(--rc-surface-container);
    border: 1px solid var(--rc-outline);
    border-radius: var(--rc-control-radius);
    color: var(--rc-text);
    cursor: pointer;
    flex-shrink: 0;
    font-size: 1rem;
    line-height: 1;
    padding: 6px 10px;
    transition: background 0.15s;
    white-space: nowrap;
  }
  .icon-btn:hover { background: color-mix(in srgb, var(--rc-text) 14%, transparent); }
  .icon-btn.add-btn {
    background: var(--rc-accent-container);
    border-color: var(--rc-accent-container);
    color: var(--rc-on-accent);
  }
  .icon-btn.add-btn:hover { filter: brightness(1.05); }
  .state-msg { color: var(--rc-text-secondary); padding: 40px 24px; text-align: center; }
  .error-msg { color: var(--error-color, #f44336); }
  .retry {
    background: var(--rc-surface-container);
    border: 1px solid var(--rc-outline);
    border-radius: var(--rc-control-radius);
    color: var(--rc-text);
    cursor: pointer;
    display: inline-block;
    margin-top: 10px;
    padding: 6px 16px;
    transition: background 0.15s;
  }
  .retry:hover { background: color-mix(in srgb, var(--rc-text) 12%, transparent); }
  .grid { display: grid; gap: 8px; padding: 8px; }
  .empty { color: var(--rc-text-secondary); padding: 32px; text-align: center; }
  .inline-detail { animation: slideDown 0.2s ease-out; grid-column: 1 / -1; }
  @keyframes slideDown {
    from { opacity: 0; transform: translateY(-6px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .view-all {
    background: var(--rc-surface-container);
    border: 1px solid var(--rc-outline);
    border-radius: var(--rc-control-radius);
    box-sizing: border-box;
    color: var(--rc-accent);
    cursor: pointer;
    display: block;
    font-size: 0.88rem;
    margin: 0 8px 12px;
    padding: 10px;
    text-align: center;
    transition: background 0.15s;
    width: calc(100% - 16px);
  }
  .view-all:hover { background: color-mix(in srgb, var(--rc-text) 9%, transparent); }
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
  :host([data-appearance="material"]) dialog {
    background: var(--rc-surface);
    color: var(--rc-text);
  }
  dialog::backdrop { background: rgba(0, 0, 0, 0.6); }
  .dialog-header {
    align-items: center;
    background: var(--rc-surface-container);
    border-bottom: 1px solid var(--rc-outline);
    display: flex;
    gap: 8px;
    padding: 12px 16px;
    position: sticky;
    top: 0;
    z-index: 1;
  }
`;
```

**B2c — wrap `render()` body in `<ha-card>`.** Open `<ha-card>` right before
`<div class="header">` and close `</ha-card>` right after the last in-card block
(the "Search Sonarr →" fallthrough link), immediately before `<dialog>`. (See the
"Sonarr-specific prerequisite" note above and radarr `src/card.ts:583` / `:653`.)

**B2d — add the version banner** at end of file (after the `customCards.push`):

```ts
console.info('%c SONARR-CARD %c 0.1.1 ', 'background:#3aafda;color:#1a1a1a;font-weight:700', 'background:#333;color:#fff');
```

(Use a Sonarr-blue swatch `#3aafda` rather than radarr's orange `#f5a623`. The
version string should match the manifest bump in Task B7.)

**Status: needs port** (none of the token layer or reflection exists in sonarr).

### B3. `filter-chips.ts` — tokenize (MD3 checkmark + shape)

**Source:** radarr `src/components/filter-chips.ts:17-56`.

Replace sonarr `src/components/filter-chips.ts` `static styles` block with the
radarr tokenized version. **Note:** radarr moved the `.count` from an inline
`opacity/margin-left` span to a pill with a tinted background; the sonarr render
uses `this.counts ? … this.counts[f.key] ?? 0` while radarr uses
`this.counts != null && this.counts[f.key] != null`. Keep sonarr's render markup
as-is (it works); only swap the `static styles`:

```ts
static styles = css`
  :host {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 10px 16px;
  }
  button {
    background: var(--rc-chip-bg, rgba(255, 255, 255, 0.05));
    border: 1px solid var(--rc-outline, rgba(255, 255, 255, 0.09));
    border-radius: var(--rc-chip-radius, 20px);
    color: var(--rc-text-secondary, var(--secondary-text-color));
    cursor: pointer;
    font-size: 0.82rem;
    letter-spacing: 0.02em;
    padding: 4px 14px;
    transition: background 0.15s, color 0.15s, border-color 0.15s;
  }
  button.active::before { content: var(--rc-chip-check, ""); }
  button:hover {
    background: color-mix(in srgb, var(--rc-text, #fff) 8%, transparent);
    color: var(--rc-text, var(--primary-text-color));
  }
  button.active {
    background: var(--rc-accent-container, var(--primary-color));
    border-color: var(--rc-accent-container, var(--primary-color));
    color: var(--rc-on-accent, var(--text-primary-color, #fff));
    font-weight: 600;
  }
  .count {
    background: color-mix(in srgb, var(--rc-text, #fff) 15%, transparent);
    border-radius: 10px;
    font-size: 0.75rem;
    font-weight: 600;
    padding: 1px 6px;
  }
  button.active .count {
    background: color-mix(in srgb, var(--rc-on-accent, #000) 22%, transparent);
  }
`;
```

> Optional polish (matches radarr render): change the count span to
> `html` <span class="count">${this.counts[f.key]}</span>`` only when the count is
> defined, so the new pill style renders with a leading space. Not required for
> the port to work.

**Status: needs port.** Sonarr's chips are all hardcoded `rgba()`.

### B4. `series-poster.ts` — tokenize surfaces (badges stay semantic)

**Source:** radarr `src/components/movie-poster.ts:33-56` (`.wrap.selected`,
`img`, `.placeholder`).

**Sonarr differences to preserve:** sonarr's poster has a 4-state badge
(`available` green, `missing` grey, `downloading` orange, `unmonitored`), **no
`.placeholder` element** (sonarr always renders `<img>` and hides on error), and
**no `.progress-bar` overlay** on the poster. So only the `.wrap.selected` and
`img` rules change; there is no `.placeholder` to tokenize.

Sonarr current (`src/components/series-poster.ts:31-38`):

```ts
.wrap.selected {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 2px var(--primary-color), 0 6px 20px rgba(0, 0, 0, 0.35);
}
img {
  background: rgba(255, 255, 255, 0.04);
  display: block; height: 100%; object-fit: cover; width: 100%;
}
```

Sonarr target:

```ts
.wrap.selected {
  border-color: var(--rc-accent, var(--primary-color));
  box-shadow: 0 0 0 2px var(--rc-accent, var(--primary-color)), 0 6px 20px rgba(0, 0, 0, 0.35);
}
img {
  background: var(--rc-surface-container, rgba(255, 255, 255, 0.04));
  display: block; height: 100%; object-fit: cover; width: 100%;
}
```

Leave the `.badge.*` semantic colors unchanged. **Status: needs port.**

> Optional follow-up (out of scope for this sync): sonarr's poster lacks the
> placeholder block and download progress bar that radarr's poster has. Not part
> of the appearance port; track separately if desired.

### B5. `series-detail.ts` — tokenize panel / buttons / selects / season rows

**Source:** radarr `src/components/movie-detail.ts:22-141`.

This is the most adaptation-heavy component because sonarr's detail panel has
**extra structure radarr lacks**: per-season rows (`.seasons`, `.season-row`,
`.toggle`, `.toggle.on`, `.icon-btn`), a `MonitorScope` select, and uses
`button.action` instead of bare `button`. Radarr instead has a download-progress
block. Tokenize the **surface/text/control** rules; keep semantic
(`#43a047`/`#f44336`/etc.) and structural (toggle switch) colors.

Apply these substitutions to sonarr `src/components/series-detail.ts` `static
styles`:

- `.panel`: drop `backdrop-filter: blur(8px)`; set
  `background: var(--rc-surface-container, rgba(255, 255, 255, 0.04))`,
  `border: 1px solid var(--rc-outline, rgba(255, 255, 255, 0.08))`,
  `border-radius: var(--rc-radius, 12px)`.
- `h2`: add `color: var(--rc-text, var(--primary-text-color))`.
- `.meta`: `color: var(--rc-text-secondary, var(--secondary-text-color))`.
- `.overview`: `color: var(--rc-text, var(--primary-text-color))`.
- `.season-row` border-bottom: `1px solid var(--rc-outline, rgba(255,255,255,0.06))`.
- `.season-row .count`: `var(--rc-text-secondary, var(--secondary-text-color))`.
- `.season-row .name`: optionally `color: var(--rc-text, …)`.
- `.toggle` (off state) background: keep structural, but may use
  `color-mix(in srgb, var(--rc-text, #fff) 18%, transparent)` instead of
  `rgba(255,255,255,0.18)` so it's visible on light Material. `.toggle.on` keeps
  `var(--primary-color)` → may map to `var(--rc-accent, var(--primary-color))`.
  `.toggle::after` knob stays `#fff`.
- `.icon-btn` (season search button): background
  `var(--rc-surface-container, rgba(255,255,255,0.07))`, border
  `var(--rc-outline, rgba(255,255,255,0.12))`, color
  `var(--rc-text, var(--primary-text-color))`, radius
  `var(--rc-control-radius, 6px)`; hover
  `color-mix(in srgb, var(--rc-text, #fff) 13%, transparent)`.
- `button.action`: background `var(--rc-surface-container, …)`, border
  `var(--rc-outline, …)`, color `var(--rc-text, …)`, radius
  `var(--rc-control-radius, 8px)`; hover
  `color-mix(in srgb, var(--rc-text, #fff) 12%, transparent)`.
- `button.primary`: background/border `var(--rc-accent-container, var(--primary-color))`,
  color `var(--rc-on-accent, var(--text-primary-color, #fff))`.
- `button.danger`: keep `#f44336`.
- `.form-row label`: `var(--rc-text-secondary, var(--secondary-text-color))`.
- `select`: background `var(--rc-surface-container, rgba(255,255,255,0.06))`,
  border `var(--rc-outline, rgba(255,255,255,0.1))`, color
  `var(--rc-text, var(--primary-text-color))`, radius
  `var(--rc-control-radius, 6px)`.
- `.add-error`: keep `var(--error-color, #f44336)`.

(No `.poster-placeholder`, `.progress-*`, or `.download-progress` rules in sonarr
— skip those radarr lines.)

**Status: needs port.** Use the radarr `movie-detail.ts` final state
(`src/components/movie-detail.ts`) as the canonical token-mapping reference for
the shared rules.

### B6. `editor.ts` — add the Appearance select

**Source:** radarr `src/editor.ts:88-97`.

**Sonarr difference:** sonarr's editor is leaner — no `DOMAIN` constant, no
instance dropdown (just an `entry_id` text input), and a `_checkbox` helper. The
Appearance select still drops in cleanly because `_str` already accepts any
`keyof CardConfig` (and `appearance` becomes one after Task B1). Insert after the
Card Title field (`src/editor.ts:42`):

```ts
<div class="field">
  <label>Appearance</label>
  <select @change=${this._str('appearance')}>
    ${(['glass', 'material'] as const).map(a => html`
      <option value=${a} ?selected=${(c.appearance ?? 'glass') === a}>
        ${a === 'glass' ? 'Glass (default)' : 'Material You'}
      </option>
    `)}
  </select>
</div>
```

**Status: needs port.**

### B7. Build, card-version bump, manifest bump

- `custom_components/sonarr_hacs/__init__.py:18` — bump `_CARD_VERSION = "1"` to a
  new value (e.g. `"2"`) so HA serves the rebuilt bundle (cache-buster on
  `?v=`). Radarr is at `"15"`; sonarr just needs *a* bump.
- `custom_components/sonarr_hacs/manifest.json:4` — bump `"version": "0.1.0"` to
  `"0.1.1"` (match the banner string from B2d).
- `npm run build` must succeed (the only frontend gate; no Lit unit tests).
  Confirm tokens landed: `grep -c -- '--rc-' custom_components/sonarr_hacs/www/sonarr-hacs-card.js` is non-zero.
- Re-run backend tests: `pytest` (sonarr has 40 passing; A1/A2 should add/keep
  green — see Task A5 for new tests).

**Note:** sonarr has **no `dev/` docker HA instance** (radarr does). The radarr
plan's Task 7 visual matrix used `dev/ha-config/themes/*.yaml`. Sonarr cannot run
that matrix without standing up a dev instance — see Open Questions.

---

# Section C — README + screenshots

**Source:** radarr `README.md` and `docs/images/` (+ `docs/images/README.md`
image guide). Radarr's README structure:

- Title + one-line pitch.
- **HACS badge** (`my.home-assistant.io/badges/hacs_repository.svg`, linking to
  the HACS redirect with `owner`/`repository`/`category=integration`).
- **Buy Me a Coffee badge** (orange button image linking to the BMC profile).
- **Hero image** `![Radarr Card](docs/images/hero.png)`.
- Features list (includes a "Two looks" bullet for Glass/Material).
- **Appearance** section with a Glass dark/light table, a Material You dark/light
  table, and an "Other views" table (detail panel + add).
- Requirements, Installation (HACS + manual), Card Configuration (YAML +
  full option table including `appearance`), Sensors, Services.

Radarr `docs/images/` contains: `hero.png`, `glass-dark.png`, `glass-light.png`,
`material-dark.png`, `material-light.png`, `detail-panel.png`, `add-movie.png`,
plus `docs/images/README.md` (the capture guide listing those filenames).

**Sonarr current README** has: title + pitch, Features, Requirements,
Installation, Card Configuration table, Sensors, Services. It is **missing**: the
HACS badge, the Buy Me a Coffee badge, the hero image, the Appearance section,
and any screenshots. It has no `docs/images/` directory.

### C1. Add badges + hero to sonarr README

Add under the title (adapt owner/repo — see Open Questions on the repo slug;
sonarr's `card.ts` documentationURL still says `YOUR_USERNAME/sonarr-card`):

```md
[![Open your Home Assistant instance and add this integration.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=<OWNER>&repository=sonarr-card&category=integration)

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/<BMC_USER>)

![Sonarr Card](docs/images/hero.png)
```

### C2. Add an Appearance section + "Two looks" feature bullet

Add a "Two looks — choose **Glass** … or **Material You** …" bullet to Features,
add an `appearance: glass # glass | material` line to the YAML example, add an
`| `appearance` | `glass` | … |` row to the option table, and add an Appearance
gallery mirroring radarr's (Glass dark/light, Material dark/light, Other views).

### C3. Create `docs/images/` + image guide

Create `docs/images/README.md` (the capture guide) listing the Sonarr filenames:
`hero.png`, `glass-dark.png`, `glass-light.png`, `material-dark.png`,
`material-light.png`, `detail-panel.png`, and **`add-series.png`** (radarr's is
`add-movie.png`). The "Add" capture description should reference Sonarr's lookup
search and the monitor-scope add form rather than TMDB.

**Status:** Section C is **all new** for sonarr. The actual screenshot PNGs do
**not exist** — see Open Questions.

---

# Ordered task list (execution order)

Bug fixes first (independent, low-risk, keeps tests green), then the appearance
system (depends on the `<ha-card>` wrap), then docs.

- [ ] **Task A1** — `custom_components/sonarr_hacs/api.py`: wrap `delete_series`
      DELETE in try/except, swallow 404.
- [ ] **Task A2** — same file: `_request` returns `None` for 204, else
      `try: json() except aiohttp.ContentTypeError: return None`.
- [ ] **Task A3** — `src/card.ts` `_onDeleteSeries`: move `await this._loadData()`
      into a `finally`.
- [ ] **Task A4** — `src/card.ts` `_renderGrid`: change `?showBadge=` to
      `.showBadge=` on `<sonarr-series-poster>`.
- [ ] **Task A5** — add backend tests mirroring radarr's
      `test_delete_movie_ignores_404` / `test_delete_movie_raises_on_server_error`
      (adapt to `delete_series` + sonarr base URL `http://localhost:8989/api/v3`).
      Run `pytest` — confirm still green (40 + new).
- [ ] **Task A6** — `npm run build`; commit
      `fix: idempotent delete, tolerate non-JSON 200, always refresh, honor badges toggle`.
- [ ] **Task B0** — `src/ha-types.ts`: add `themes?: { darkMode?: boolean };`.
- [ ] **Task B1** — `src/types.ts`: add `appearance?: 'glass' | 'material';` to
      `CardConfig`.
- [ ] **Task B2** — `src/card.ts`: (a) reflection + hardened dark detection in
      `updated()`; (b) replace `static styles` with the token block; (c) wrap
      `render()` body in `<ha-card>…</ha-card>` and strip `background`/
      `border-radius`/`overflow` from the old `:host`; (d) add the version banner.
      `npm run build`.
- [ ] **Task B3** — `src/components/filter-chips.ts`: replace `static styles`
      with the tokenized MD3 chip block. `npm run build`.
- [ ] **Task B4** — `src/components/series-poster.ts`: tokenize `.wrap.selected`
      and `img` (badges stay semantic). `npm run build`.
- [ ] **Task B5** — `src/components/series-detail.ts`: tokenize panel, text,
      season rows, `.icon-btn`, `button.action`, `button.primary`, `select`,
      `.form-row label` (semantic + toggle structural colors preserved).
      `npm run build`.
- [ ] **Task B6** — `src/editor.ts`: insert the Appearance `<select>` after Card
      Title. `npm run build`.
- [ ] **Task B7** — bump `_CARD_VERSION` (`__init__.py`) and manifest `version`;
      final `npm run build`; confirm `grep -c -- '--rc-' …card.js` non-zero;
      `pytest`. Commit `feat: Material You / Glass appearance system`.
- [ ] **Task C1** — README: add HACS + Buy Me a Coffee badges + hero image ref.
- [ ] **Task C2** — README: "Two looks" feature bullet, `appearance` YAML line +
      option-table row, Appearance gallery section.
- [ ] **Task C3** — create `docs/images/` + `docs/images/README.md` capture guide
      (Sonarr filenames incl. `add-series.png`). Commit
      `docs: appearance section, badges, image guide`.
- [ ] **(deferred)** capture and drop the real screenshot PNGs (see Open
      Questions) — README image refs will 404 until then.

---

# Open questions / can't-port-automatically

1. **Screenshots don't exist.** Real Sonarr card screenshots
   (`hero.png`, `glass-dark/light.png`, `material-dark/light.png`,
   `detail-panel.png`, `add-series.png`) have not been captured. Options:
   - **(a) Placeholders + image guide now** (mirrors radarr's early commit
     `ff7c4b9` "add screenshot placeholders and image guide"): commit
     `docs/images/README.md` and wire the README refs, accepting broken-image
     icons until captures land. **Recommended** — unblocks the README port.
   - **(b) Capture later**: stand up a dev HA with Sonarr, install the card,
     produce the Glass×{light,dark} and Material×{light,dark} pairs plus detail
     and add views, then drop the PNGs. Requires a running Sonarr + dev HA, which
     sonarr-card does not currently have (see #2).
   The plan assumes (a): create the guide + refs in Task C3; defer real captures.

2. **No `dev/` docker HA instance in sonarr-card.** Radarr's appearance plan
   verified the 4-state visual matrix in a dockerized dev HA with
   `dev/ha-config/themes/{glass_test,light_test}.yaml`. Sonarr has no `dev/`
   tree. Either (a) port radarr's `dev/` harness (out of scope here, sizable), or
   (b) accept that the appearance port is verified only by `npm run build` +
   manual install in the user's own HA. **Recommend (b) for this sync**; the
   token CSS is identical to radarr's verified version, so the risk is low.

3. **Repo / owner slug + Buy Me a Coffee handle.** Sonarr's
   `card.ts` documentationURL is the placeholder
   `https://github.com/YOUR_USERNAME/sonarr-card`, and there is no BMC handle on
   record. The HACS badge, BMC badge, and documentationURL all need the real
   `owner`/`repository`/BMC username before publishing. Fill these in during
   Task C1 (and optionally fix the `documentationURL` in `card.ts` while there).

4. **`hacs.json` / integration display name.** Confirm sonarr's `hacs.json` name
   and the integration's display name ("Sonarr Card") are publish-ready; radarr
   did a "rename display name" + "update repo URLs" pass (commits `14cf414`,
   `98d4bef`) that may have a sonarr equivalent still pending. Not blocking the
   code port; flag for the release pass.

5. **`<ha-card>` wrap regression surface.** Wrapping sonarr's body in `<ha-card>`
   (Task B2c) changes the outer surface from a self-painted `:host` background to
   the theme's `ha-card`. On non-Material (Glass) this is the intended fix
   (matches Mushroom/theme cards) but is a *visible* change for existing sonarr
   users on upgrade — verify it looks right against a couple of common themes
   before release.
