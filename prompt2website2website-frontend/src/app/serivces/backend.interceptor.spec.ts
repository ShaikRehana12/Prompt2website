import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TimeoutError } from 'rxjs';
import { AuthApiService, UserResponse } from './auth';
import { backendCredentialsInterceptor } from './backend.interceptor';

describe('backendCredentialsInterceptor', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([backendCredentialsInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify({ ignoreCancelled: true });
  });

  it('fetches the backend CSRF token and sends it with credentialed mutations', () => {
    const client = TestBed.inject(HttpClient);
    let response: unknown;

    client.post('http://localhost:8081/api/auth/register', {}).subscribe((value) => {
      response = value;
    });

    const csrf = http.expectOne('http://localhost:8081/api/auth/csrf');
    expect(csrf.request.withCredentials).toBe(true);
    expect(csrf.request.responseType).toBe('text');
    csrf.flush('test-csrf-token');

    const registration = http.expectOne(
      'http://localhost:8081/api/auth/register',
    );
    expect(registration.request.withCredentials).toBe(true);
    expect(registration.request.headers.get('X-XSRF-TOKEN')).toBe(
      'test-csrf-token',
    );
    registration.flush({ message: 'Registration received.' });

    expect(response).toEqual({ message: 'Registration received.' });

    let verificationResponse: unknown;
    TestBed.inject(AuthApiService)
      .verifyEmail('taylor@example.com', '123456')
      .subscribe((value) => {
        verificationResponse = value;
      });

    const verification = http.expectOne(
      'http://localhost:8081/api/auth/verify-email',
    );
    expect(verification.request.method).toBe('POST');
    expect(verification.request.body).toEqual({
      email: 'taylor@example.com',
      code: '123456',
    });
    expect(verification.request.withCredentials).toBe(true);
    expect(verification.request.headers.get('X-XSRF-TOKEN')).toBe(
      'test-csrf-token',
    );
    verification.flush({ message: 'Email verified. You can now sign in.' });
    expect(verificationResponse).toEqual({
      message: 'Email verified. You can now sign in.',
    });
  });

  it('sends verification fields with CSRF and times out if the response stalls', () => {
    vi.useFakeTimers();
    const auth = TestBed.inject(AuthApiService);
    let responseError: unknown;

    auth.verifyEmail('taylor@example.com', '123456').subscribe({
      error: (error: unknown) => {
        responseError = error;
      },
    });

    const csrf = http.expectOne('http://localhost:8081/api/auth/csrf');
    expect(csrf.request.withCredentials).toBe(true);
    csrf.flush('test-csrf-token');

    const verification = http.expectOne(
      'http://localhost:8081/api/auth/verify-email',
    );
    expect(verification.request.method).toBe('POST');
    expect(verification.request.body).toEqual({
      email: 'taylor@example.com',
      code: '123456',
    });
    expect(verification.request.withCredentials).toBe(true);
    expect(verification.request.headers.get('X-XSRF-TOKEN')).toBe(
      'test-csrf-token',
    );

    vi.advanceTimersByTime(15_000);

    expect(responseError).toBeInstanceOf(TimeoutError);
  });

  it('clears the stale profile when a private API rejects the expired session', () => {
    const client = TestBed.inject(HttpClient);
    const auth = TestBed.inject(AuthApiService);
    const user: UserResponse = {
      id: 2,
      name: 'Taylor Green',
      email: 'taylor@example.com',
    };
    auth.setCurrentUser(user);

    let responseError: unknown;
    client.get('http://localhost:8081/api/projects').subscribe({
      error: (error: unknown) => {
        responseError = error;
      },
    });

    const request = http.expectOne('http://localhost:8081/api/projects');
    request.flush(
      { message: 'Forbidden' },
      { status: 403, statusText: 'Forbidden' },
    );

    expect(responseError).toBeInstanceOf(HttpErrorResponse);
    expect(auth.currentUserProfile()).toBeNull();
  });
});
