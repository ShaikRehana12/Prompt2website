import { ChangeDetectorRef, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage, AuthApiService } from '../serivces/auth';

@Component({
  selector: 'app-otp',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="auth-page">
      <section class="auth-card otp-card" aria-labelledby="otp-title">
        <a class="auth-brand" routerLink="/" aria-label="Prompt2Website home">
          <span class="brand-mark">P</span>
          <span>
            <strong>Prompt2Website</strong>
            <small>IDEA TO APPLICATION</small>
          </span>
        </a>

        <a class="back-link" routerLink="/auth">← Back to sign in</a>

        <div class="otp-icon">✉</div>
        <div class="eyebrow">SECURE YOUR ACCOUNT</div>
        <h1 id="otp-title">Verify your email</h1>
        @if (registrationMessage) {
          <p class="success-message" role="status">{{ registrationMessage }}</p>
        }

        <p class="muted">
          Enter the six-digit verification code sent to
          <strong>{{ email || 'your email address' }}</strong>.
        </p>

        @if (!email) {
          <p class="error-message" role="alert">
            This verification session has expired. Register again to request a new code.
          </p>
        }

        <form (ngSubmit)="verifyCode()">
          <label for="otp">Verification code</label>
          <input
            id="otp"
            name="otp"
            class="otp-input"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            [(ngModel)]="code"
            placeholder="000000"
            required
          />

          @if (errorMessage) {
            <p class="error-message" role="alert">{{ errorMessage }}</p>
          }

          @if (notice) {
            <p class="success-message">{{ notice }}</p>
          }

          <button
            class="button button-primary full-width"
            type="submit"
            [disabled]="!email || submitting || verificationSucceeded"
          >
            {{ submitting ? 'Verifying…' : 'Verify email' }}
          </button>
        </form>

        <button
          class="text-button"
          type="button"
          (click)="resendCode()"
          [disabled]="!email || resending"
        >
          Didn't receive a code? Resend
        </button>

        @if (verificationSucceeded) {
          <div class="success-backdrop">
            <section
              class="success-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="verification-success-title"
            >
              <div class="success-icon" aria-hidden="true">✓</div>
              <div class="eyebrow">VERIFICATION COMPLETE</div>
              <h2 id="verification-success-title">Your email is verified</h2>
              <p>{{ successMessage }}</p>
              <button
                class="button button-primary full-width"
                type="button"
                (click)="continueToLogin()"
              >
                Continue to sign in
              </button>
            </section>
          </div>
        }
      </section>
    </main>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100%;
      color: var(--text, #10233f);
      font-family: inherit;
    }

    * {
      box-sizing: border-box;
    }

    .auth-page {
      display: grid;
      min-height: 680px;
      place-items: center;
      padding: 48px 20px;
      background:
        radial-gradient(ellipse at 15% 10%, rgba(86, 129, 238, 0.12), transparent 38%),
        var(--page, #f4f7fb);
    }

    .auth-card {
      width: min(100%, 440px);
      padding: 34px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 18px;
      background: var(--surface, #fff);
      box-shadow: 0 18px 55px rgba(16, 35, 63, 0.1);
    }

    .auth-brand {
      display: flex;
      align-items: center;
      gap: 11px;
      width: fit-content;
      margin-bottom: 24px;
      color: var(--text, #10233f);
      text-decoration: none;
    }

    .brand-mark {
      display: grid;
      width: 40px;
      height: 40px;
      place-items: center;
      border-radius: 12px;
      background: linear-gradient(135deg, #2563eb, #7569ff);
      color: #fff;
      font-size: 19px;
      font-weight: 800;
    }

    .auth-brand strong,
    .auth-brand small {
      display: block;
    }

    .auth-brand strong {
      font-size: 14px;
    }

    .auth-brand small {
      margin-top: 4px;
      color: var(--muted, #60728a);
      font-size: 8px;
      letter-spacing: 1.1px;
    }

    .back-link {
      display: block;
      width: fit-content;
      margin-bottom: 22px;
      color: var(--blue, #1649a6);
      font-size: 11px;
      font-weight: 700;
    }

    .otp-icon {
      display: grid;
      width: 48px;
      height: 48px;
      margin-bottom: 16px;
      place-items: center;
      border-radius: 50%;
      background: var(--blue-soft, #e8f0ff);
      color: var(--blue, #1649a6);
      font-size: 21px;
      font-weight: 700;
    }

    .eyebrow {
      color: var(--blue, #1649a6);
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1.2px;
    }

    .otp-card h1 {
      margin: 9px 0;
      color: var(--text, #10233f);
      font-size: clamp(25px, 6vw, 32px);
      letter-spacing: -0.8px;
    }

    .muted {
      margin: 0 0 24px;
      color: var(--muted, #60728a);
      font-size: 12px;
      line-height: 1.7;
    }

    .muted strong {
      color: var(--text, #10233f);
      overflow-wrap: anywhere;
    }

    form {
      display: grid;
      gap: 10px;
    }

    form label {
      color: var(--text, #10233f);
      font-size: 10px;
      font-weight: 700;
    }

    .otp-input {
      width: 100%;
      min-height: 48px;
      padding: 0 13px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 8px;
      outline: none;
      background: var(--page, #f5f8fc);
      color: var(--text, #10233f);
      font: inherit;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: 0.45em;
      text-align: center;
    }

    .otp-input:focus {
      border-color: var(--blue, #1649a6);
      box-shadow: 0 0 0 3px rgba(22, 73, 166, 0.1);
    }

    .error-message,
    .success-message {
      margin: 0;
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 10px;
      line-height: 1.5;
    }

    .error-message {
      background: rgba(180, 35, 24, 0.08);
      color: #b42318;
    }

    .success-message {
      background: rgba(22, 134, 92, 0.08);
      color: #16865c;
    }

    .button {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      min-height: 45px;
      padding: 0 15px;
      border: 0;
      border-radius: 8px;
      font: inherit;
      font-size: 11px;
      font-weight: 750;
      cursor: pointer;
    }

    .button-primary {
      background: var(--blue, #1649a6);
      color: #fff;
    }

    .button-primary:hover:not(:disabled) {
      background: var(--blue-hover, #103b88);
    }

    .button:disabled {
      cursor: wait;
      opacity: 0.65;
    }

    .full-width {
      width: 100%;
    }

    .text-button {
      display: block;
      margin: 14px auto 0;
      padding: 8px;
      border: 0;
      background: transparent;
      color: var(--blue, #1649a6);
      font: inherit;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }

    .text-button:disabled {
      cursor: wait;
      opacity: 0.6;
    }

    .success-backdrop {
      position: fixed;
      z-index: 1000;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 20px;
      background: rgba(16, 35, 63, 0.62);
      backdrop-filter: blur(5px);
    }

    .success-modal {
      width: min(100%, 380px);
      padding: 28px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 18px;
      background: var(--surface, #fff);
      color: var(--text, #10233f);
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.22);
      text-align: center;
    }

    .success-icon {
      display: grid;
      width: 58px;
      height: 58px;
      margin: 0 auto 16px;
      place-items: center;
      border: 1px solid rgba(22, 134, 92, 0.2);
      border-radius: 50%;
      background: rgba(22, 134, 92, 0.1);
      color: #16865c;
      font-size: 30px;
      font-weight: 800;
    }

    .success-modal h2 {
      margin: 9px 0;
      font-size: clamp(22px, 5vw, 27px);
      letter-spacing: -0.5px;
    }

    .success-modal p {
      margin: 0 0 22px;
      color: var(--muted, #60728a);
      font-size: 12px;
      line-height: 1.6;
    }

    @media (max-width: 480px) {
      .auth-page {
        min-height: 600px;
        padding: 28px 14px;
      }

      .auth-card {
        padding: 25px 20px;
      }
    }
  `],
})
export class OtpComponent {
  email = '';
  registrationMessage = '';
  code = '';
  errorMessage = '';
  notice = '';
  successMessage = '';
  verificationSucceeded = false;
  submitting = false;
  resending = false;

  constructor(
    private router: Router,
    private auth: AuthApiService,
    private readonly changeDetector: ChangeDetectorRef,
    title: Title,
  ) {
    title.setTitle('Verify your email | Prompt2Website');

    const state = window.history.state as {
      email?: unknown;
      message?: unknown;
    };

    try {
      this.email = sessionStorage.getItem('p2w-email') ?? '';
    } catch {
      this.email = '';
    }

    if (typeof state.email === 'string') {
      this.email = state.email;
    }
    if (typeof state.message === 'string') {
      this.registrationMessage = state.message;
    }
  }

  async verifyCode(): Promise<void> {
    this.errorMessage = '';
    this.notice = '';

    if (!this.email) {
      this.errorMessage = 'Register again to request a verification code.';
      return;
    }

    if (!/^\d{6}$/.test(this.code)) {
      this.errorMessage = 'Please enter a six-digit code.';
      return;
    }

    this.submitting = true;
    try {
      const response = await firstValueFrom(
        this.auth.verifyEmail(this.email, this.code),
      );
      try {
        sessionStorage.removeItem('p2w-email');
      } catch {
        // Verification succeeded; session storage is only used for navigation.
      }
      this.successMessage = response.message;
      this.verificationSucceeded = true;
    } catch (error) {
      this.errorMessage = apiErrorMessage(
        error,
        'Email verification failed. Check the code and try again.',
      );
    } finally {
      this.submitting = false;
      this.changeDetector.markForCheck();
    }
  }

  async continueToLogin(): Promise<void> {
    await this.router.navigate(['/auth'], {
      state: { message: this.successMessage },
    });
  }

  async resendCode(): Promise<void> {
    this.errorMessage = '';
    this.notice = '';
    this.resending = true;

    try {
      const response = await firstValueFrom(this.auth.resendOtp(this.email));
      this.notice = response.message;
    } catch (error) {
      this.errorMessage = apiErrorMessage(
        error,
        'A new verification code could not be requested.',
      );
    } finally {
      this.resending = false;
      this.changeDetector.markForCheck();
    }
  }
}