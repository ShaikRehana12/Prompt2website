import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage, AuthApiService } from '../serivces/auth';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="register-page">
      <section class="register-card" aria-labelledby="register-title">
        <a class="brand" routerLink="/" aria-label="Prompt2Website home">
          <span class="brand-mark">P</span>
          <span class="brand-copy">
            <strong>Prompt2Website</strong>
            <small>IDEA TO APPLICATION</small>
          </span>
        </a>

        <div class="form-heading">
          <span class="eyebrow">CREATE YOUR ACCOUNT</span>
          <h1 id="register-title">Start building your next idea.</h1>
          <p>
            Create an account to organize your projects and save your blueprints.
          </p>
        </div>

        <form class="register-form" (ngSubmit)="register()">
          <div class="field-group">
            <label for="name">Your name</label>
            <input
              id="name"
              name="name"
              type="text"
              [(ngModel)]="name"
              autocomplete="name"
              placeholder="e.g. Rehana Shaik"
              maxlength="80"
              required
            />
          </div>

          <div class="field-group">
            <label for="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              [(ngModel)]="email"
              autocomplete="email"
              placeholder="you@example.com"
              maxlength="254"
              required
            />
          </div>

          <div class="field-group">
            <label for="password">Password</label>
            <div class="password-field">
              <input
                id="password"
                name="password"
                [type]="showPassword ? 'text' : 'password'"
                [(ngModel)]="password"
                autocomplete="new-password"
                placeholder="Create a password"
                minlength="8"
                maxlength="72"
                required
              />
              <button
                type="button"
                class="visibility-button"
                [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                (click)="showPassword = !showPassword"
              >
                {{ showPassword ? 'Hide' : 'Show' }}
              </button>
            </div>
            <small class="field-hint">Use at least 8 characters.</small>
          </div>

          <div class="field-group">
            <label for="confirmPassword">Confirm password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              [type]="showPassword ? 'text' : 'password'"
              [(ngModel)]="confirmPassword"
              autocomplete="new-password"
              placeholder="Enter your password again"
              required
            />
          </div>

          <label class="terms-row">
            <input
              name="acceptedTerms"
              type="checkbox"
              [(ngModel)]="acceptedTerms"
            />
            <span>
              I agree to the <a routerLink="/">Terms of Service</a> and
              <a routerLink="/">Privacy Policy</a>.
            </span>
          </label>

          @if (errorMessage) {
            <p class="form-error" role="alert">{{ errorMessage }}</p>
          }

          @if (!csrfReady && !csrfLoading) {
            <button
              class="submit-button"
              type="button"
              (click)="initializeCsrf()"
            >
              Retry secure connection
            </button>
          }

          <button
            class="submit-button"
            type="submit"
            [disabled]="!csrfReady || submitting"
          >
            {{
              csrfLoading
                ? 'Preparing secure registration…'
                : submitting
                  ? 'Creating account…'
                  : 'Create account'
            }}
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <p class="login-prompt">
          Already have an account?
          <a routerLink="/auth">Sign in</a>
        </p>

      </section>

      <p class="page-caption">
        From your first idea to a clear project blueprint.
      </p>
    </main>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100%;
      color: var(--text, #edf2ff);
      font-family: Inter, "Segoe UI", Arial, sans-serif;
    }

    * {
      box-sizing: border-box;
    }

    .register-page {
      display: grid;
      min-height: 100vh;
      place-items: center;
      padding: 42px 18px;
      background:
        radial-gradient(ellipse at 12% 12%, rgba(80, 107, 230, 0.18), transparent 38%),
        radial-gradient(ellipse at 90% 85%, rgba(92, 75, 210, 0.14), transparent 38%),
        var(--page, #080d1b);
    }

    .register-card {
      width: min(100%, 470px);
      padding: 34px;
      border: 1px solid var(--border, rgba(145, 164, 205, 0.2));
      border-radius: 17px;
      background: var(--surface, #111b30);
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.25);
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 11px;
      margin-bottom: 32px;
      color: var(--text, #edf2ff);
      text-decoration: none;
    }

    .brand-mark {
      display: grid;
      place-items: center;
      width: 39px;
      height: 39px;
      border-radius: 11px;
      background: linear-gradient(135deg, #7569ff, #438eff);
      color: #fff;
      font-size: 19px;
      font-weight: 800;
      box-shadow: 0 5px 18px rgba(93, 102, 255, 0.25);
    }

    .brand-copy strong,
    .brand-copy small {
      display: block;
    }

    .brand-copy strong {
      font-size: 14px;
      letter-spacing: -0.3px;
    }

    .brand-copy small {
      margin-top: 4px;
      color: var(--muted, #9ba9c3);
      font-size: 8px;
      letter-spacing: 1.1px;
    }

    .form-heading {
      margin-bottom: 23px;
    }

    .eyebrow {
      color: #a69fff;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1.3px;
    }

    .form-heading h1 {
      margin: 10px 0 9px;
      color: var(--text, #edf2ff);
      font-size: clamp(26px, 6vw, 34px);
      line-height: 1.15;
      letter-spacing: -1px;
    }

    .form-heading p {
      margin: 0;
      color: var(--muted, #9ba9c3);
      font-size: 12px;
      line-height: 1.7;
    }

    .register-form {
      display: grid;
      gap: 15px;
    }

    .field-group {
      display: grid;
      gap: 7px;
    }

    .field-group label {
      color: var(--text, #edf2ff);
      font-size: 10px;
      font-weight: 700;
    }

    .field-group input {
      width: 100%;
      min-height: 43px;
      padding: 0 12px;
      border: 1px solid var(--border, rgba(145, 164, 205, 0.25));
      border-radius: 8px;
      outline: none;
      background: var(--page, #0b1324);
      color: var(--text, #edf2ff);
      font: inherit;
      font-size: 11px;
      transition: border-color 0.2s, box-shadow 0.2s;
    }

    .field-group input::placeholder {
      color: var(--muted, #8493ad);
    }

    .field-group input:focus {
      border-color: #8178ff;
      box-shadow: 0 0 0 3px rgba(117, 105, 255, 0.14);
    }

    .password-field {
      position: relative;
    }

    .password-field input {
      padding-right: 60px;
    }

    .visibility-button {
      position: absolute;
      top: 50%;
      right: 11px;
      padding: 5px;
      transform: translateY(-50%);
      border: 0;
      background: transparent;
      color: #aaa4ff;
      font: inherit;
      font-size: 9px;
      font-weight: 700;
      cursor: pointer;
    }

    .field-hint {
      color: var(--muted, #9ba9c3);
      font-size: 8px;
    }

    .terms-row {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      color: var(--muted, #aab6cb);
      font-size: 9px;
      line-height: 1.6;
      cursor: pointer;
    }

    .terms-row input {
      width: 14px;
      height: 14px;
      flex: 0 0 14px;
      margin: 1px 0 0;
      accent-color: #7569ff;
    }

    .terms-row a,
    .login-prompt a {
      color: #aaa4ff;
      font-weight: 700;
      text-decoration: none;
    }

    .terms-row a:hover,
    .login-prompt a:hover {
      text-decoration: underline;
    }

    .form-error {
      margin: -4px 0 0;
      color: #ff9a9a;
      font-size: 10px;
      line-height: 1.5;
    }

    .submit-button {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      min-height: 45px;
      padding: 0 15px;
      border: 0;
      border-radius: 8px;
      background: linear-gradient(100deg, #655cf6, #487ef5);
      color: #fff;
      font: inherit;
      font-size: 11px;
      font-weight: 750;
      cursor: pointer;
      box-shadow: 0 8px 25px rgba(101, 92, 246, 0.2);
      transition: transform 0.2s, filter 0.2s;
    }

    .submit-button:hover {
      transform: translateY(-1px);
      filter: brightness(1.08);
    }

    .login-prompt {
      margin: 19px 0;
      color: var(--muted, #9ba9c3);
      font-size: 10px;
      text-align: center;
    }

    .login-prompt a {
      margin-left: 4px;
    }

    .demo-notice {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      padding: 11px;
      border: 1px solid rgba(135, 161, 206, 0.2);
      border-radius: 8px;
      background: rgba(91, 124, 183, 0.08);
      color: var(--muted, #aab6cb);
    }

    .demo-notice > span {
      color: #91baff;
      font-size: 13px;
    }

    .demo-notice p {
      margin: 0;
      font-size: 8px;
      line-height: 1.6;
    }

    .page-caption {
      margin: 17px 0 0;
      color: var(--muted, #8493ad);
      font-size: 9px;
      text-align: center;
    }

    @media (max-width: 520px) {
      .register-page {
        padding: 24px 13px;
      }

      .register-card {
        padding: 25px 20px;
      }

      .brand {
        margin-bottom: 27px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        transition-duration: 0.01ms !important;
      }
    }
  `],
})
export class RegisterComponent implements OnInit {
  name = '';
  email = '';
  password = '';
  confirmPassword = '';
  acceptedTerms = false;
  showPassword = false;
  errorMessage = '';
  submitting = false;
  csrfReady = false;
  csrfLoading = false;

  constructor(
    private readonly router: Router,
    private readonly auth: AuthApiService,
  ) {}

  ngOnInit(): void {
    void this.initializeCsrf();
  }

  async initializeCsrf(): Promise<void> {
    this.errorMessage = '';
    this.csrfReady = false;
    this.csrfLoading = true;

    try {
      await firstValueFrom(this.auth.loadCsrfToken());
      this.csrfReady = true;
    } catch (error) {
      this.errorMessage = apiErrorMessage(
        error,
        'Could not initialize secure registration. Please try again.',
      );
    } finally {
      this.csrfLoading = false;
    }
  }

  async register(): Promise<void> {
    this.errorMessage = '';

    if (!this.csrfReady) {
      this.errorMessage =
        'Secure registration is still initializing. Please wait and try again.';
      return;
    }

    const normalizedEmail = this.email.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!this.name.trim()) {
      this.errorMessage = 'Please enter your name.';
      return;
    }

    if (!emailPattern.test(normalizedEmail)) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }

    if (this.password.length < 8) {
      this.errorMessage = 'Your password must be at least 8 characters long.';
      return;
    }

    if (this.password.length > 72) {
      this.errorMessage = 'Your password must be no more than 72 characters long.';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'The passwords do not match.';
      return;
    }

    if (!this.acceptedTerms) {
      this.errorMessage = 'Please accept the Terms of Service and Privacy Policy.';
      return;
    }

    this.submitting = true;
    try {
      const response = await firstValueFrom(
        this.auth.register({
          name: this.name.trim(),
          email: normalizedEmail,
          password: this.password,
        }),
      );

      try {
        sessionStorage.setItem('p2w-email', normalizedEmail);
      } catch {
        // Navigation state still carries the address for this transition.
      }

      const navigated = await this.router.navigate(['/verify-email'], {
        state: { email: normalizedEmail, message: response.message },
      });
      if (!navigated) {
        this.errorMessage =
          'Your registration was received, but the verification page could not be opened.';
      }
    } catch (error) {
      this.errorMessage = apiErrorMessage(
        error,
        'Registration failed. Please review your details and try again.',
      );
    } finally {
      this.submitting = false;
    }
  }
}