import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { Series } from '../types.js';

function seriesStatus(s: Series): 'available' | 'downloading' | 'missing' | 'unmonitored' {
  if (s.inQueue) return 'downloading';
  if (!s.monitored) return 'unmonitored';
  // available only when episodes are actually downloaded (backend-derived)
  if (s.available) return 'available';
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
      border-color: var(--rc-accent, var(--primary-color));
      box-shadow: 0 0 0 2px var(--rc-accent, var(--primary-color)), 0 6px 20px rgba(0, 0, 0, 0.35);
    }
    img {
      background: var(--rc-surface-container, rgba(255, 255, 255, 0.04));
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
