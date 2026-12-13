import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import {
  catchError,
  finalize,
  map,
  Observable,
  of,
  shareReplay,
  tap,
  TimeoutError,
  timeout,
  throwError,
} from 'rxjs';
import { API_BASE_URL } from './api-config';

export const CSRF_HEADER_NAME = 'X-XSRF-TOKEN';
const AUTH_REQUEST_TIMEOUT_MS = 15_000;

export interface AuthMessageResponse {
  message: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface UserResponse {
  id: number;
  name: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly baseUrl = `${API_BASE_URL}/api/auth`;
  private csrfTokenValue: string | null = null;
  private csrfTokenRequest: Observable<string> | null = null;
  private readonly currentUserValue = signal<UserResponse | null>(null);
  readonly currentUserProfile = this.currentUserValue.asReadonly();
  readonly sessionReady = signal(false);

  constructor(private readonly http: HttpClient) {}

  loadCsrfToken(): Observable<string> {
    if (this.csrfTokenValue) {
      return of(this.csrfTokenValue);
    }

    let request = this.csrfTokenRequest;
    if (!request) {
      request = this.http
        .get(`${this.baseUrl}/csrf`, {
          responseType: 'text',
          withCredentials: true,
        })
        .pipe(
          timeout({ first: AUTH_REQUEST_TIMEOUT_MS }),
          map((token) => {
            const value = token.trim();
            if (!value) {
              throw new Error('The server did not return a CSRF token.');
            }
            this.csrfTokenValue = value;
            return value;
          }),
          catchError((error: unknown) => {
            this.csrfTokenRequest = null;
            return throwError(() => error);
          }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
      this.csrfTokenRequest = request;
    }

    return request;
  }

  register(request: RegisterRequest) {
    return this.http.post<AuthMessageResponse>(
      `${this.baseUrl}/register`,
      request,
    ).pipe(timeout({ first: AUTH_REQUEST_TIMEOUT_MS }));
  }

  verifyEmail(email: string, code: string) {
    return this.http.post<AuthMessageResponse>(
      `${this.baseUrl}/verify-email`,
      { email, code },
    ).pipe(timeout({ first: AUTH_REQUEST_TIMEOUT_MS }));
  }

  resendOtp(email: string) {
    return this.http.post<AuthMessageResponse>(
      `${this.baseUrl}/resend-otp`,
      { email },
    ).pipe(timeout({ first: AUTH_REQUEST_TIMEOUT_MS }));
  }

  login(email: string, password: string) {
    return this.http.post<UserResponse>(
      `${this.baseUrl}/login`,
      { email, password },
    ).pipe(
      timeout({ first: AUTH_REQUEST_TIMEOUT_MS }),
      tap((user) => this.setCurrentUser(user)),
    );
  }

  currentUser() {
    return this.http.get<UserResponse>(`${this.baseUrl}/me`).pipe(
      timeout({ first: AUTH_REQUEST_TIMEOUT_MS }),
      tap((user) => this.setCurrentUser(user)),
      catchError((error: unknown) => {
        if (
          error instanceof HttpErrorResponse &&
          (error.status === 401 || error.status === 403)
        ) {
          this.clearCurrentUser();
        }
        return throwError(() => error);
      }),
    );
  }

  restoreSession(): Observable<UserResponse | null> {
    return this.currentUser().pipe(
      map((user): UserResponse | null => user),
      catchError(() => of(null)),
      finalize(() => this.sessionReady.set(true)),
    );
  }

  logout() {
    this.clearCurrentUser();
    return this.http.post<void>(`${this.baseUrl}/logout`, {}).pipe(
      timeout({ first: AUTH_REQUEST_TIMEOUT_MS }),
      finalize(() => this.clearCurrentUser()),
    );
  }

  setCurrentUser(user: UserResponse): void {
    this.currentUserValue.set(user);
    this.sessionReady.set(true);
  }

  clearCurrentUser(): void {
    this.currentUserValue.set(null);
    this.sessionReady.set(true);
  }
}

export function displayUserName(user: UserResponse | null): string {
  return user?.name.trim() || user?.email || '';
}

export function displayUserInitial(user: UserResponse | null): string {
  return displayUserName(user).trim().charAt(0).toLocaleUpperCase();
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof TimeoutError) {
    return 'The server took too long to respond. Please try again.';
  }

  if (error instanceof HttpErrorResponse) {
    const body = error.error as {
      message?: unknown;
      detail?: unknown;
      title?: unknown;
      errors?: unknown;
    } | null;
    if (typeof body?.message === 'string') {
      return body.message;
    }
    if (typeof body?.detail === 'string') {
      return body.detail;
    }
    if (typeof body?.title === 'string') {
      return body.title;
    }
    if (Array.isArray(body?.errors)) {
      const messages = body.errors.filter(
        (value): value is string => typeof value === 'string',
      );
      if (messages.length) {
        return messages.join(' ');
      }
    }
    if (error.status === 0) {
      return 'Could not reach the server. Check that the backend is running and try again.';
    }
    if (error.status === 403) {
      return 'Request rejected (403 Forbidden). Refresh the page to obtain a new security token, then try again.';
    }
    return `Request failed (${error.status}). ${fallback}`;
  }

  return fallback;
}
