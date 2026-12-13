import { Component, inject, OnInit } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterOutlet,
  RouterLinkActive,
} from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  apiErrorMessage,
  AuthApiService,
  displayUserInitial,
  displayUserName,
} from './serivces/auth';
import { UiFeedbackService } from './serivces/ui-feedback';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterOutlet, RouterLinkActive],
  template: `
    <div
      class="app-shell"
      [class.dark-theme]="darkTheme"
      [class.light-theme]="!darkTheme"
    >

      <!-- Navigation -->
      <header class="topbar">

        <a class="brand" routerLink="/" aria-label="Prompt2Website home">
          <span class="brand-mark">P</span>

          <span class="brand-text">
            <span class="brand-name">Prompt2Website</span>
            <span class="brand-caption">IDEA TO APPLICATION</span>
          </span>
        </a>

        <nav class="topbar-actions" aria-label="Main navigation">
          <a
            class="nav-link"
            routerLink="/"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
          >
            Home
          </a>

          <a
            class="nav-link"
            routerLink="/dashboard"
            routerLinkActive="active"
          >
            Generator
          </a>

          @if (auth.sessionReady() && auth.currentUserProfile()) {
            <a
              class="nav-link"
              routerLink="/workspace"
              routerLinkActive="active"
            >
              Workspace
            </a>
            <div class="nav-account">
              <span class="nav-avatar" aria-hidden="true">{{ userInitial }}</span>
              <span class="nav-user-name">{{ userName }}</span>
              <button class="logout-button" type="button" (click)="logout()">
                Sign out
              </button>
            </div>
          } @else if (auth.sessionReady()) {
            <a class="auth-link" routerLink="/auth">
              Log in
            </a>

            <a class="nav-cta" routerLink="/register">
              Get started <span aria-hidden="true">→</span>
            </a>
          }

          <button
            class="theme-button"
            type="button"
            (click)="toggleTheme()"
            [attr.aria-label]="darkTheme ? 'Switch to light mode' : 'Switch to dark mode'"
            [attr.aria-pressed]="darkTheme"
          >
            <span class="theme-icon">{{ darkTheme ? '☀' : '☾' }}</span>
            <span>{{ darkTheme ? 'Light Mode' : 'Dark Mode' }}</span>
          </button>
        </nav>
        @if (logoutError) {
          <p class="logout-error" role="alert">{{ logoutError }}</p>
        }
      </header>

      <!-- Main Content -->
      <main class="app-main">
        <router-outlet></router-outlet>
      </main>

      <!-- Footer -->
      <footer class="site-footer">

        <div class="footer-main">

          <div class="footer-brand-section">

            <a class="brand footer-brand" routerLink="/">
              <span class="brand-mark">P</span>

              <span class="brand-text">
                <span class="brand-name">Prompt2Website</span>
                <span class="brand-caption">IDEA TO APPLICATION</span>
              </span>
            </a>

            <p class="footer-description">
              A clearer first step from your idea to your next project.
              Turn your requirements into a structured development blueprint.
            </p>

          </div>

          <nav class="footer-links" aria-label="Footer navigation">

            <h2>Explore</h2>

            <a routerLink="/">Home</a>
            <a routerLink="/dashboard">Project Generator</a>
            <a routerLink="/auth">Get Started</a>

          </nav>

          <div class="footer-links">

            <h2>Platform</h2>

            <a routerLink="/dashboard">Create Project</a>
            <a routerLink="/workspace">Project Architecture</a>
            <a routerLink="/dashboard">Project History</a>

          </div>

        </div>

        <div class="footer-bottom">

          <span>
            © {{ currentYear }} Prompt2Website
          </span>

          <span>
            Made for ideas that deserve to be built.
          </span>

        </div>

      </footer>

      @if (feedback.confirmation(); as dialog) {
        <div class="feedback-backdrop">
          <section
            class="feedback-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="feedback-dialog-title"
            aria-describedby="feedback-dialog-message"
          >
            <span class="feedback-dialog-mark" [class.danger-mark]="dialog.tone === 'danger'">
              {{ dialog.tone === 'danger' ? '!' : '✓' }}
            </span>
            <h2 id="feedback-dialog-title">{{ dialog.title }}</h2>
            <p id="feedback-dialog-message">{{ dialog.message }}</p>
            <div class="feedback-dialog-actions">
              <button type="button" class="feedback-cancel" (click)="feedback.resolveConfirmation(false)">Cancel</button>
              <button
                type="button"
                class="feedback-confirm"
                [class.danger-action]="dialog.tone === 'danger'"
                (click)="feedback.resolveConfirmation(true)"
              >{{ dialog.confirmLabel }}</button>
            </div>
          </section>
        </div>
      }

      @if (feedback.toast(); as toast) {
        <div class="feedback-toast" [class.toast-success]="toast.tone === 'success'" [class.toast-error]="toast.tone === 'error'" [attr.role]="toast.tone === 'error' ? 'alert' : 'status'" aria-live="polite">
          <span>{{ toast.message }}</span>
          <button type="button" aria-label="Dismiss notification" (click)="feedback.dismissToast()">×</button>
        </div>
      }

    </div>
  `,

  styles: [`

    /* =====================================
       GLOBAL THEME VARIABLES
    ===================================== */

    :host {
      display: block;
      min-height: 100vh;
      font-family: Inter, "Segoe UI", Arial, sans-serif;
    }

    * {
      box-sizing: border-box;
    }

    .app-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;

      --transition-speed: .25s;

      transition:
        background var(--transition-speed) ease,
        color var(--transition-speed) ease;
    }

    /* LIGHT THEME */

    .light-theme {
      color-scheme: light;

      --page: #f5f8fc;
      --surface: #ffffff;
      --surface-secondary: #edf3fa;
      --surface-hover: #e8eff8;

      --text: #10233f;
      --muted: #60728a;
      --subtle: #8796aa;

      --border: #d9e3ef;

      --primary: #1649a6;
      --primary-hover: #103c8c;
      --primary-soft: #e8efff;

      --accent: #655cf6;
      --accent-soft: #f0efff;

      --success: #16865c;
      --danger: #b42332;

      --shadow: 0 12px 35px rgba(25, 48, 80, .08);

      background: var(--page);
      color: var(--text);
    }

    /* DARK THEME */

    .dark-theme {
      color-scheme: dark;

      --page: #080d1b;
      --surface: #10182b;
      --surface-secondary: #111c30;
      --surface-hover: #1a2740;

      --text: #edf2ff;
      --muted: #9ba9c3;
      --subtle: #7889a5;

      --border: rgba(151, 164, 211, .17);

      --primary: #655cf6;
      --primary-hover: #7971ff;
      --primary-soft: rgba(101, 92, 246, .15);

      --accent: #8b81ff;
      --accent-soft: rgba(139, 129, 255, .13);

      --success: #70dcb0;
      --danger: #ff818c;

      --shadow: 0 15px 40px rgba(0, 0, 0, .25);

      background: var(--page);
      color: var(--text);
    }

    /* =====================================
       TOP NAVIGATION
    ===================================== */

    .topbar {
      min-height: 76px;
      padding: 0 7%;

      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;

      position: relative;
      z-index: 10;

      background: var(--surface);
      border-bottom: 1px solid var(--border);

      transition: background .25s, border-color .25s;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 11px;

      color: var(--text);
      text-decoration: none;
    }

    .brand-mark {
      width: 36px;
      height: 36px;

      display: grid;
      place-items: center;

      border-radius: 10px;

      background: linear-gradient(135deg, #7569ff, #438eff);

      color: #ffffff;
      font-size: 20px;
      font-weight: 800;

      box-shadow: 0 5px 18px rgba(101, 92, 246, .25);
    }

    .brand-text {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .brand-name {
      color: var(--text);
      font-size: 16px;
      font-weight: 800;
      letter-spacing: -.5px;
    }

    .brand-caption {
      color: var(--muted);
      font-size: 8px;
      font-weight: 750;
      letter-spacing: 1.5px;
    }

    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 27px;
    }

    .nav-link {
      position: relative;
      padding: 9px 0;

      color: var(--muted);
      text-decoration: none;

      font-size: 13px;
      font-weight: 600;

      transition: color .2s;
    }

    .nav-link:hover,
    .nav-link.active {
      color: var(--primary);
    }

    .auth-link {
      color: var(--muted);
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      transition: color 0.2s;
    }

    .auth-link:hover {
      color: var(--primary);
    }

    .nav-cta {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      min-height: 38px;
      padding: 0 14px;
      border-radius: 8px;
      background: var(--accent, #655cf6);
      color: #fff;
      font-size: 12px;
      font-weight: 700;
      text-decoration: none;
      transition: background 0.2s, transform 0.2s;
    }

    .nav-cta:hover {
      background: var(--primary-hover, #7971ff);
      transform: translateY(-1px);
    }

    .nav-account {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }

    .nav-avatar {
      display: grid;
      width: 34px;
      height: 34px;
      flex: 0 0 34px;
      place-items: center;
      border: 1px solid var(--border);
      border-radius: 50%;
      background: var(--primary-soft);
      color: var(--primary);
      font-size: 13px;
      font-weight: 800;
    }

    .nav-user-name {
      max-width: 150px;
      overflow: hidden;
      color: var(--text);
      font-size: 12px;
      font-weight: 700;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .logout-button {
      min-height: 36px;
      padding: 0 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface-secondary);
      color: var(--text);
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .logout-button:hover {
      border-color: var(--accent);
    }

    .logout-error {
      position: absolute;
      top: 100%;
      right: 7%;
      z-index: 20;
      margin: 8px 0;
      padding: 10px 12px;
      border: 1px solid rgba(217, 76, 92, 0.25);
      border-radius: 8px;
      background: var(--surface);
      color: var(--danger);
      font-size: 12px;
      box-shadow: var(--shadow);
    }

    .feedback-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: grid;
      place-items: center;
      padding: 20px;
      background: rgba(8, 13, 27, .55);
      backdrop-filter: blur(4px);
    }

    .feedback-dialog {
      width: min(100%, 430px);
      padding: 26px;
      border: 1px solid var(--border);
      border-radius: 16px;
      background: var(--surface);
      color: var(--text);
      box-shadow: var(--shadow);
    }

    .feedback-dialog-mark {
      display: grid;
      width: 40px;
      height: 40px;
      place-items: center;
      border-radius: 12px;
      background: var(--primary-soft);
      color: var(--primary);
      font-weight: 800;
    }

    .feedback-dialog-mark.danger-mark { background: color-mix(in srgb, var(--danger) 13%, var(--surface)); color: var(--danger); }
    .feedback-dialog h2 { margin: 18px 0 8px; font-size: 19px; }
    .feedback-dialog p { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.6; }
    .feedback-dialog-actions { display: flex; justify-content: flex-end; gap: 9px; margin-top: 24px; }
    .feedback-cancel, .feedback-confirm {
      min-height: 39px;
      padding: 0 14px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface-secondary);
      color: var(--text);
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .feedback-confirm { border-color: var(--primary); background: var(--primary); color: #fff; }
    .feedback-confirm.danger-action { border-color: var(--danger); background: var(--danger); }

    .feedback-toast {
      position: fixed;
      top: 92px;
      right: 22px;
      z-index: 1100;
      display: flex;
      align-items: center;
      gap: 16px;
      max-width: min(440px, calc(100vw - 32px));
      padding: 13px 15px;
      border: 1px solid var(--border);
      border-left: 4px solid var(--accent);
      border-radius: 10px;
      background: var(--surface);
      color: var(--text);
      box-shadow: var(--shadow);
      font-size: 12px;
      line-height: 1.5;
    }
    .feedback-toast.toast-success { border-left-color: var(--success); }
    .feedback-toast.toast-error { border-left-color: var(--danger); }
    .feedback-toast button { border: 0; background: transparent; color: var(--muted); font-size: 20px; cursor: pointer; }

    .nav-link.active::after {
      content: '';
      position: absolute;

      left: 0;
      right: 0;
      bottom: 0;

      height: 2px;
      border-radius: 5px;

      background: var(--primary);
    }

    /* =====================================
       THEME SWITCH
    ===================================== */

    .theme-button {
      min-height: 38px;
      padding: 0 14px;

      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;

      border: 1px solid var(--border);
      border-radius: 8px;

      background: var(--surface-secondary);
      color: var(--text);

      font-size: 12px;
      font-weight: 700;

      cursor: pointer;

      transition:
        background .2s,
        border-color .2s,
        transform .2s;
    }

    .theme-button:hover {
      background: var(--surface-hover);
      border-color: var(--accent);
      transform: translateY(-1px);
    }

    .theme-icon {
      font-size: 16px;
    }

    /* =====================================
       MAIN CONTENT
    ===================================== */

    .app-main {
      flex: 1;
      min-width: 0;
      width: 100%;
      background: var(--page);
      transition: background .25s;
    }

    /* =====================================
       FOOTER
    ===================================== */

    .site-footer {
      padding: 45px 7% 20px;

      background: var(--surface);
      border-top: 1px solid var(--border);

      transition: background .25s, border-color .25s;
    }

    .footer-main {
      display: grid;
      grid-template-columns: 1.5fr .7fr .7fr;
      gap: 65px;

      padding-bottom: 35px;
    }

    .footer-description {
      max-width: 340px;
      margin: 18px 0 0;

      color: var(--muted);
      font-size: 12px;
      line-height: 1.8;
    }

    .footer-links {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
    }

    .footer-links h2 {
      margin: 0 0 6px;

      color: var(--text);
      font-size: 13px;
      font-weight: 750;
    }

    .footer-links a {
      color: var(--muted);
      font-size: 12px;
      text-decoration: none;

      transition: color .2s;
    }

    .footer-links a:hover {
      color: var(--primary);
    }

    .footer-bottom {
      min-height: 45px;
      padding-top: 17px;

      display: flex;
      justify-content: space-between;
      gap: 15px;

      border-top: 1px solid var(--border);

      color: var(--subtle);
      font-size: 10px;
    }

    /* =====================================
       RESPONSIVE DESIGN
    ===================================== */

    @media (max-width: 800px) {
      .topbar {
        padding: 0 5%;
      }

      .footer-main {
        gap: 35px;
      }
    }

    @media (max-width: 600px) {
      .topbar {
        min-height: 68px;
        padding: 0 16px;
      }

      .auth-link,
      .nav-cta {
        font-size: 10px;
      }

      .nav-cta {
        min-height: 35px;
        padding: 0 9px;
      }

      .topbar-actions {
        gap: 10px;
      }

      .brand-name {
        font-size: 14px;
      }

      .topbar-actions {
        gap: 13px;
      }

      .nav-link {
        font-size: 11px;
      }

      .theme-button {
        min-height: 35px;
        padding: 0 9px;
        font-size: 10px;
      }

      .footer-main {
        grid-template-columns: 1fr 1fr;
        gap: 30px 15px;
      }

      .footer-brand-section {
        grid-column: 1 / -1;
      }

      .footer-bottom {
        flex-direction: column;
        gap: 9px;
      }
    }

    @media (max-width: 380px) {
      .brand-caption {
        font-size: 7px;
      }

      .topbar-actions {
        gap: 9px;
      }

      .nav-link {
        font-size: 10px;
      }

      .theme-button {
        gap: 4px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        transition-duration: .01ms !important;
      }
    }

  `]
})
export class AppComponent implements OnInit {

  darkTheme = false;
  logoutError = '';

  readonly currentYear = new Date().getFullYear();

  readonly auth = inject(AuthApiService);
  readonly feedback = inject(UiFeedbackService);
  private readonly router = inject(Router);

  constructor() {
    this.loadTheme();
  }

  get userName(): string {
    return displayUserName(this.auth.currentUserProfile());
  }

  get userInitial(): string {
    return displayUserInitial(this.auth.currentUserProfile());
  }

  ngOnInit(): void {
    this.auth.restoreSession().subscribe();
  }

  async logout(): Promise<void> {
    this.logoutError = '';
    try {
      await firstValueFrom(this.auth.logout());
    } catch (error) {
      this.logoutError = apiErrorMessage(
        error,
        'Could not confirm sign out with the server.',
      );
    } finally {
      this.auth.clearCurrentUser();
      await this.router.navigateByUrl('/');
    }
  }

  /**
   * Load the previously selected theme.
   */
  private loadTheme(): void {
    try {
      this.darkTheme =
        localStorage.getItem('p2w-theme') === 'dark';
    } catch {
      this.darkTheme = false;
    }
  }

  /**
   * Switch between light and dark themes.
   */
  toggleTheme(): void {
    this.darkTheme = !this.darkTheme;

    try {
      localStorage.setItem(
        'p2w-theme',
        this.darkTheme ? 'dark' : 'light'
      );
    } catch {
      // Theme still works for the current session.
    }
  }
}
