import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthApiService, UserResponse } from './auth';
import { backendCredentialsInterceptor } from './backend.interceptor';

describe('AuthApiService session profile', () => {
  let auth: AuthApiService;
  let http: HttpTestingController;

  const user: UserResponse = {
    id: 8,
    name: 'Taylor Green',
    email: 'taylor@example.com',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([backendCredentialsInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify({ ignoreCancelled: true }));

  it('restores the profile from the backend session on refresh', async () => {
    const restored = firstValueFrom(auth.restoreSession());
    const request = http.expectOne('http://localhost:8081/api/auth/me');

    expect(request.request.withCredentials).toBe(true);
    request.flush(user);

    await expect(restored).resolves.toEqual(user);
    expect(auth.currentUserProfile()).toEqual(user);
    expect(auth.sessionReady()).toBe(true);
  });

  it('retains the profile returned by successful login', async () => {
    const login = firstValueFrom(auth.login('taylor@example.com', 'password'));
    const csrf = http.expectOne('http://localhost:8081/api/auth/csrf');
    csrf.flush('test-csrf-token');

    const request = http.expectOne('http://localhost:8081/api/auth/login');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('test-csrf-token');
    request.flush(user);

    await expect(login).resolves.toEqual(user);
    expect(auth.currentUserProfile()).toEqual(user);
  });

  it('clears stale profile state when the session is rejected', async () => {
    auth.setCurrentUser(user);
    const restored = firstValueFrom(auth.restoreSession());
    const request = http.expectOne('http://localhost:8081/api/auth/me');
    request.flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' },
    );

    await expect(restored).resolves.toBeNull();
    expect(auth.currentUserProfile()).toBeNull();
    expect(auth.sessionReady()).toBe(true);
  });

  it('clears the frontend profile and invalidates the backend session on logout', async () => {
    auth.setCurrentUser(user);
    const logout = firstValueFrom(auth.logout());

    expect(auth.currentUserProfile()).toBeNull();

    const csrf = http.expectOne('http://localhost:8081/api/auth/csrf');
    expect(csrf.request.withCredentials).toBe(true);
    csrf.flush('test-csrf-token');

    const request = http.expectOne('http://localhost:8081/api/auth/logout');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('test-csrf-token');
    request.flush(null, { status: 204, statusText: 'No Content' });

    await expect(logout).resolves.toBeNull();
    expect(auth.currentUserProfile()).toBeNull();
  });
});
