import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-tech-logo',
  standalone: true,
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      @switch (technology) {
        @case ('React') {
          <g fill="none" stroke="currentColor" stroke-width="1.25">
            <ellipse cx="12" cy="12" rx="9.5" ry="3.7" />
            <ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(60 12 12)" />
            <ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(120 12 12)" />
          </g>
          <circle cx="12" cy="12" r="1.6" fill="currentColor" />
        }
        @case ('Angular') {
          <path d="M12 1.5 22 5l-1.6 13.2L12 22.5 3.6 18.2 2 5z" fill="currentColor" />
          <path d="m12 5.2-5 12h2.5l1-2.6h3l1 2.6H17l-5-12Zm0 3.8 1.1 3.5h-2.2Z" fill="#fff" />
        }
        @case ('Vue.js') {
          <path d="M1.5 4h5l5.5 8L17.5 4h5L12 21z" fill="currentColor" />
          <path d="M6.5 4h3l2 3 2-3h3l-5 7z" fill="currentColor" opacity=".48" />
        }
        @case ('Spring Boot') {
          <path d="M19.8 3.2C12.2 3.5 6.1 5.7 4.3 10.1c-1.4 3.4.8 6.3 4.1 6.3 4.9 0 8.6-5.3 11.4-13.2Z" fill="currentColor" />
          <path d="M3.3 21c2-5.7 5.3-9.1 10.2-12" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" />
        }
        @case ('Node.js') {
          <path d="m12 1.8 9 5.1v10.2l-9 5.1-9-5.1V6.9z" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.7" />
          <text x="12" y="14.5" fill="currentColor" font-size="7" font-weight="800" text-anchor="middle">JS</text>
        }
        @case ('Django') {
          <text x="12" y="17" fill="currentColor" font-size="14" font-weight="800" text-anchor="middle">dj</text>
        }
        @case ('MySQL') {
          <path d="M3 15c2.4-4.9 5.2-7.1 8.3-6.1 2.2.7 2.3 3.4 4.6 3.4 1.3 0 2.5-.8 4.1-2.5-.2 4.2-2.2 6.3-5.2 6.3-3.1 0-3.6-3.4-5.5-3.4-1.6 0-3.1 1.6-4.5 4.7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" />
          <text x="12" y="22" fill="currentColor" font-size="4.3" font-weight="800" text-anchor="middle">MySQL</text>
        }
        @case ('H2 Database') {
          <text x="12" y="17" fill="currentColor" font-size="12" font-weight="800" text-anchor="middle">H₂</text>
        }
        @case ('MongoDB') {
          <path d="M12 2.2c-3.1 4-5.1 7-5.1 10.2a5.1 5.1 0 0 0 10.2 0C17.1 9.2 15.1 6.2 12 2.2Z" fill="currentColor" />
          <path d="M12 5.2v13" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="1.1" />
        }
        @default {
          <text x="12" y="16" fill="currentColor" font-size="10" font-weight="800" text-anchor="middle">{{ fallback }}</text>
        }
      }
    </svg>
  `,
  styles: [`
    :host {
      display: inline-grid;
      place-items: center;
      overflow: hidden;
    }

    svg {
      display: block;
      width: 76%;
      height: 76%;
      overflow: visible;
      font-family: Arial, sans-serif;
    }
  `],
  host: {
    '[attr.data-tech]': 'technology',
    'aria-hidden': 'true',
  },
})
export class TechLogoComponent {
  @Input() technology = '';

  get fallback(): string {
    return this.technology
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';
  }
}
