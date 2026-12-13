import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { AuthApiService, UserResponse } from './serivces/auth';
import { AppComponent } from './app';

describe('AppComponent authentication navigation', () => {
  const loggedInUser: UserResponse = {
    id: 1,
    name: 'Taylor Green',
    email: 'taylor@example.com',
  };
  const profile = signal<UserResponse | null>(null);
  const sessionReady = signal(false);
  const authApi = {
    currentUserProfile: profile,
    sessionReady,
    restoreSession: vi.fn(() => {
      sessionReady.set(true);
      return of(profile());
    }),
    logout: vi.fn(() => {
      profile.set(null);
      return of(undefined);
    }),
    clearCurrentUser: vi.fn(() => {
      profile.set(null);
      sessionReady.set(true);
    }),
  };

  let fixture: ComponentFixture<AppComponent>;

  beforeEach(async () => {
    vi.clearAllMocks();
    profile.set(null);
    sessionReady.set(false);

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        { provide: AuthApiService, useValue: authApi },
      ],
    }).compileComponents();
  });

  function createApp(): void {
    fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
  }

  it('restores the authenticated profile on startup and shows its name and initial', () => {
    profile.set(loggedInUser);
    createApp();

    const navigation = fixture.nativeElement.querySelector(
      '[aria-label="Main navigation"]',
    ) as HTMLElement;

    expect(authApi.restoreSession).toHaveBeenCalledOnce();
    expect(navigation.textContent).toContain('Taylor Green');
    expect(navigation.querySelector('.nav-avatar')?.textContent?.trim()).toBe('T');
    expect(navigation.textContent).not.toContain('Log in');
    expect(navigation.textContent).not.toContain('Get started');
  });

  it('shows logged-out actions after restoring an anonymous session', () => {
    createApp();

    const navigation = fixture.nativeElement.querySelector(
      '[aria-label="Main navigation"]',
    ) as HTMLElement;

    expect(navigation.textContent).toContain('Log in');
    expect(navigation.textContent).toContain('Get started');
    expect(navigation.querySelector('.nav-account')).toBeNull();
  });

  it('clears the displayed account when the user signs out', async () => {
    profile.set(loggedInUser);
    sessionReady.set(true);
    createApp();

    await fixture.componentInstance.logout();
    fixture.detectChanges();

    const navigation = fixture.nativeElement.querySelector(
      '[aria-label="Main navigation"]',
    ) as HTMLElement;

    expect(navigation.textContent).not.toContain('Taylor Green');
    expect(navigation.querySelector('.nav-account')).toBeNull();
    expect(navigation.textContent).toContain('Log in');
    expect(navigation.textContent).toContain('Get started');
  });
});
