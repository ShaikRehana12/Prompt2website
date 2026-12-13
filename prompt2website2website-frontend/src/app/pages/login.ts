import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CanActivateFn,
  Router,
  RouterLink,
  UrlTree,
} from '@angular/router';
import { catchError, firstValueFrom, map, of } from 'rxjs';
import { apiErrorMessage, AuthApiService } from '../serivces/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="auth-page">
      <section class="auth-card" aria-labelledby="auth-title">
        <a class="auth-brand" routerLink="/" aria-label="Prompt2Website home">
          <span class="brand-mark">P</span>
          <span>
            <strong>Prompt2Website</strong>
            <small>IDEA TO APPLICATION</small>
          </span>
        </a>

        <div class="auth-heading">
          <span class="eyebrow">WELCOME TO PROMPT2WEBSITE</span>
          <h1 id="auth-title">Sign in</h1>
          <p>Sign in to continue to your projects.</p>
        </div>

        @if (notice) {
          <p class="form-message success" role="status">{{ notice }}</p>
        }

        <form class="auth-form" (ngSubmit)="login()">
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

          <label for="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            [(ngModel)]="password"
            autocomplete="current-password"
            required
          />

          @if (errorMessage) {
            <p class="form-message error" role="alert">{{ errorMessage }}</p>
          }

          <button class="primary-button" type="submit" [disabled]="submitting">
            {{ submitting ? 'Signing in…' : 'Sign in' }}
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <p class="register-prompt">
          New to Prompt2Website? <a routerLink="/register">Register</a>
        </p>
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
      display: inline-flex;
      align-items: center;
      gap: 11px;
      margin-bottom: 38px;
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

    .auth-heading {
      margin-bottom: 25px;
    }

    .eyebrow {
      color: var(--blue, #1649a6);
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1.2px;
    }

    .auth-heading h1 {
      margin: 9px 0;
      color: var(--text, #10233f);
      font-size: clamp(25px, 6vw, 32px);
      letter-spacing: -0.8px;
    }

    .auth-heading p {
      margin: 0;
      color: var(--muted, #60728a);
      font-size: 12px;
      line-height: 1.7;
    }

    .auth-form {
      display: grid;
      gap: 10px;
    }

    .auth-form label {
      color: var(--text, #10233f);
      font-size: 10px;
      font-weight: 700;
    }

    .auth-form input {
      width: 100%;
      min-height: 44px;
      padding: 0 13px;
      border: 1px solid var(--border, #d9e3ef);
      border-radius: 8px;
      outline: none;
      background: var(--page, #f5f8fc);
      color: var(--text, #10233f);
      font: inherit;
      font-size: 12px;
    }

    .auth-form input:focus {
      border-color: var(--blue, #1649a6);
      box-shadow: 0 0 0 3px rgba(22, 73, 166, 0.1);
    }

    .primary-button {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      min-height: 45px;
      margin-top: 8px;
      padding: 0 15px;
      border: 0;
      border-radius: 8px;
      background: var(--blue, #1649a6);
      color: #fff;
      font: inherit;
      font-size: 11px;
      font-weight: 750;
      cursor: pointer;
    }

    .primary-button:disabled {
      cursor: wait;
      opacity: 0.7;
    }

    .form-message {
      margin: 0;
      font-size: 10px;
      line-height: 1.5;
    }

    .error {
      color: #b42318;
    }

    .success {
      margin-bottom: 16px;
      color: #16865c;
    }

    .register-prompt {
      margin: 20px 0 0;
      color: var(--muted, #60728a);
      font-size: 11px;
      text-align: center;
    }

    .register-prompt a {
      color: var(--blue, #1649a6);
      font-weight: 700;
    }

    @media (max-width: 480px) {
      .auth-page {
        min-height: 600px;
        padding: 28px 14px;
      }

      .auth-card {
        padding: 25px 20px;
      }

      .auth-brand {
        margin-bottom: 30px;
      }
    }
  `],
})
export class LoginComponent {
  email = '';
  password = '';
  errorMessage = '';
  notice = '';
  submitting = false;

  private readonly auth = inject(AuthApiService);
  private readonly router = inject(Router);

  constructor() {
    const state = window.history.state as { message?: unknown };
    if (typeof state.message === 'string') {
      this.notice = state.message;
    }
  }

  async login(): Promise<void> {
    this.errorMessage = '';
    this.submitting = true;

    try {
      const email = this.email.trim().toLowerCase();
      await firstValueFrom(this.auth.login(email, this.password));
      await this.router.navigateByUrl('/dashboard');
    } catch (error) {
      this.errorMessage = apiErrorMessage(
        error,
        'Sign in failed. Check your details and try again.',
      );
    } finally {
      this.submitting = false;
    }
  }
}

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const auth = inject(AuthApiService);
  return auth.currentUser().pipe(
    map(() => true as const),
    catchError(() => {
      auth.clearCurrentUser();
      return of(router.createUrlTree(['/auth']) as UrlTree);
    }),
  );
};
