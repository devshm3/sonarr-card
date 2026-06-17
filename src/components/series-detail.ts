import { LitElement, html, css, PropertyValues } from 'lit';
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
  // Optimistic monitored state so toggles flip instantly instead of waiting
  // for the Sonarr round-trip; reconciled against fresh data in willUpdate.
  @state() private _optimisticSeasons: Record<number, boolean> = {};
  @state() private _optimisticSeries?: boolean;

  static styles = css`
    :host { display: block; }
    .panel {
      background: var(--rc-surface-container, rgba(255, 255, 255, 0.04));
      border: 1px solid var(--rc-outline, rgba(255, 255, 255, 0.08));
      border-radius: var(--rc-radius, 12px);
      display: grid;
      gap: 16px;
      grid-template-columns: auto 1fr;
      padding: 16px;
    }
    .poster img { border-radius: 8px; display: block; width: 120px; }
    h2 { font-size: 1.15rem; margin: 0 0 4px; color: var(--rc-text, var(--primary-text-color)); }
    .meta { color: var(--rc-text-secondary, var(--secondary-text-color)); font-size: 0.82rem; line-height: 1.6; }
    .overview { font-size: 0.88rem; line-height: 1.55; margin-top: 8px; color: var(--rc-text, var(--primary-text-color)); }

    .seasons { grid-column: 1 / -1; margin-top: 4px; }
    .season-row {
      align-items: center;
      border-bottom: 1px solid var(--rc-outline, rgba(255, 255, 255, 0.06));
      display: flex;
      gap: 10px;
      padding: 8px 2px;
    }
    .season-row .name { flex: 1; font-size: 0.88rem; color: var(--rc-text, var(--primary-text-color)); }
    .season-row .count { color: var(--rc-text-secondary, var(--secondary-text-color)); font-size: 0.8rem; }
    .toggle {
      background: color-mix(in srgb, var(--rc-text, #fff) 18%, transparent);
      border: none; border-radius: 11px;
      cursor: pointer; flex-shrink: 0;
      height: 18px; position: relative; width: 32px;
      transition: background 0.15s;
    }
    .toggle.on { background: var(--rc-accent, var(--primary-color)); }
    .toggle::after {
      background: #fff; border-radius: 50%; content: '';
      height: 14px; width: 14px; position: absolute; top: 2px; left: 2px;
      transition: left 0.15s;
    }
    .toggle.on::after { left: 16px; }
    .icon-btn {
      background: var(--rc-surface-container, rgba(255, 255, 255, 0.07));
      border: 1px solid var(--rc-outline, rgba(255, 255, 255, 0.12));
      border-radius: var(--rc-control-radius, 6px); color: var(--rc-text, var(--primary-text-color));
      cursor: pointer; flex-shrink: 0; font-size: 0.8rem; padding: 4px 8px;
    }
    .icon-btn:hover { background: color-mix(in srgb, var(--rc-text, #fff) 13%, transparent); }

    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    button.action {
      background: var(--rc-surface-container, rgba(255, 255, 255, 0.07));
      border: 1px solid var(--rc-outline, rgba(255, 255, 255, 0.12));
      border-radius: var(--rc-control-radius, 8px); color: var(--rc-text, var(--primary-text-color));
      cursor: pointer; font-size: 0.84rem; padding: 6px 14px;
      transition: background 0.15s;
    }
    button.action:hover { background: color-mix(in srgb, var(--rc-text, #fff) 12%, transparent); }
    button.primary {
      background: var(--rc-accent-container, var(--primary-color));
      border-color: var(--rc-accent-container, var(--primary-color));
      color: var(--rc-on-accent, var(--text-primary-color, #fff));
    }
    button.primary:disabled { opacity: 0.5; cursor: default; }
    button.danger { border-color: #f44336; color: #f44336; }

    .add-form { grid-column: 1 / -1; }
    .form-row { align-items: center; display: flex; gap: 10px; margin-bottom: 10px; }
    .form-row label { font-size: 0.84rem; min-width: 120px; color: var(--rc-text-secondary, var(--secondary-text-color)); }
    select {
      background: var(--rc-surface-container, rgba(255, 255, 255, 0.06));
      border: 1px solid var(--rc-outline, rgba(255, 255, 255, 0.1));
      border-radius: var(--rc-control-radius, 6px); color: var(--rc-text, var(--primary-text-color));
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

  protected willUpdate(changed: PropertyValues): void {
    if (!changed.has('series')) return;
    const prev = changed.get('series') as Series | undefined;
    const sameSeries = prev != null && this.series != null && prev.id === this.series.id;
    if (sameSeries) {
      // Same series re-rendered (e.g. after a toggle refresh): drop only the
      // optimistic toggles the server has now confirmed, so a momentarily
      // stale refresh doesn't visibly revert a switch the user just flipped.
      const seasons = this.series?.seasons ?? [];
      const pending: Record<number, boolean> = {};
      for (const [num, val] of Object.entries(this._optimisticSeasons)) {
        const season = seasons.find(s => s.seasonNumber === Number(num));
        if (season && season.monitored !== val) pending[Number(num)] = val;
      }
      this._optimisticSeasons = pending;
      if (this._optimisticSeries !== undefined && this.series?.monitored === this._optimisticSeries) {
        this._optimisticSeries = undefined;
      }
      return;
    }
    // Switched to a different series: clear all transient state.
    this._optimisticSeasons = {};
    this._optimisticSeries = undefined;
    this._confirmDelete = false;
    this._addError = undefined;
    this._adding = false;
    this._profileId = undefined;
    this._folder = undefined;
    this._monitor = 'all';
    this._monitored = true;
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
    const seriesMonitored = this._optimisticSeries ?? s.monitored;
    return html`
      <div class="seasons">
        ${(s.seasons ?? []).map(season => {
          const monitored = this._optimisticSeasons[season.seasonNumber] ?? season.monitored;
          return html`
          <div class="season-row">
            <button
              class="toggle ${monitored ? 'on' : ''}"
              title="Toggle monitored"
              @click=${() => this._toggleSeason(season)}
            ></button>
            <span class="name">${season.seasonNumber === 0 ? 'Specials' : `Season ${season.seasonNumber}`}</span>
            <span class="count">${this._seasonCounts(season)}</span>
            <button class="icon-btn" title="Search season" @click=${() => this._searchSeason(season)}>⌕</button>
          </div>
        `;})}
        <div class="actions">
          <button class="action" @click=${this._toggleSeries}>
            ${seriesMonitored ? '◉ Monitored' : '◯ Unmonitored'}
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
    const next = !(this._optimisticSeasons[season.seasonNumber] ?? season.monitored);
    this._optimisticSeasons = { ...this._optimisticSeasons, [season.seasonNumber]: next };
    this.dispatchEvent(new CustomEvent('toggle-monitored', {
      detail: { series: this.series, monitored: next, seasonNumber: season.seasonNumber },
      bubbles: true, composed: true,
    }));
  }

  private _toggleSeries() {
    const next = !(this._optimisticSeries ?? this.series!.monitored);
    this._optimisticSeries = next;
    this.dispatchEvent(new CustomEvent('toggle-monitored', {
      detail: { series: this.series, monitored: next },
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
