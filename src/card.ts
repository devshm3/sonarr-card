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
