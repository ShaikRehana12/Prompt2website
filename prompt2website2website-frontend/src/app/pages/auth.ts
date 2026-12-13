import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="auth-layout">
      <div class="auth-card">
        <a class="back-link" routerLink="/">← Back to home</a>

        <div class="eyebrow">WELCOME TO PROMPT2WEBSITE</div>
        <h1>{{ isSignUp ? 'Create your account' : 'Welcome back' }}</h1>
        <p class="muted">
          {{ isSignUp
            ? 'Sign up to start creating your project.'
            : 'Sign in to continue to your projects.' }}
        </p>

        <div class="auth-tabs">
          <button
            type="button"
            [class.selected]="!isSignUp"
            (click)="isSignUp = false"
          >Sign in</button>
          <button
            type="button"
            [class.selected]="isSignUp"
            (click)="isSignUp = true"
          >Sign up</button>
        </div>

        <form (ngSubmit)="continueToVerification()">
          @if (isSignUp) {
            <label for="name">Full name</label>
            <input
              id="name"
              name="name"
              type="text"
              [(ngModel)]="name"
              placeholder="Your name"
              required
            />
          }

          <label for="email">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            [(ngModel)]="email"
            placeholder="you@example.com"
            autocomplete="email"
            required
          />

          <label for="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            [(ngModel)]="password"
            placeholder="At least 8 characters"
            autocomplete="current-password"
            minlength="8"
            required
          />

          <button class="button button-primary full-width" type="submit">
            Continue with email
          </button>
        </form>

        <p class="auth-legal">
          Continuing will take you to the email verification screen.
        </p>
      </div>
    </section>
  `,
})
export class AuthComponent {
  isSignUp = true;
  name = '';
  email = '';
  password = '';

  constructor(private router: Router) {}

  continueToVerification(): void {
    sessionStorage.setItem('p2w-email', this.email);
    this.router.navigate(['/verify-email']);
  }
}