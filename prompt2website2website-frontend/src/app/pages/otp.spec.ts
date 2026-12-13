import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthApiService } from '../serivces/auth';
import { OtpComponent } from './otp';

describe('OtpComponent', () => {
  const email = 'taylor@example.com';
  const authApi = {
    verifyEmail: vi.fn<AuthApiService['verifyEmail']>(),
    resendOtp: vi.fn<AuthApiService['resendOtp']>(),
  };

  let fixture: ComponentFixture<OtpComponent>;
  let component: OtpComponent;

  beforeEach(async () => {
    vi.clearAllMocks();
    sessionStorage.setItem('p2w-email', email);

    await TestBed.configureTestingModule({
      imports: [OtpComponent],
      providers: [
        provideRouter([]),
        { provide: AuthApiService, useValue: authApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OtpComponent);
    component = fixture.componentInstance;
    component.code = '123456';
    fixture.detectChanges();
  });

  afterEach(() => {
    sessionStorage.removeItem('p2w-email');
  });

  it('restores the verification email and shows the success modal after a successful response', async () => {
    authApi.verifyEmail.mockReturnValue(
      of({ message: 'Email verified. You can now sign in.' }),
    );

    expect(component.email).toBe(email);
    await component.verifyCode();
    await fixture.whenStable();

    expect(component.verificationSucceeded).toBe(true);
    expect(component.submitting).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="dialog"]')?.textContent)
      .toContain('Email verified');
    expect(authApi.verifyEmail).toHaveBeenCalledWith(email, '123456');
    expect(document.title).toBe('Verify your email | Prompt2Website');
  });

  it('shows invalid or expired OTP errors and exits the loading state', async () => {
    authApi.verifyEmail.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 400,
        error: { message: 'Invalid or expired code.' },
      })),
    );

    await component.verifyCode();
    fixture.detectChanges();

    expect(component.submitting).toBe(false);
    expect(component.errorMessage).toBe('Invalid or expired code.');
    expect(component.verificationSucceeded).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('shows network errors and exits the loading state', async () => {
    authApi.verifyEmail.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );

    await component.verifyCode();
    await fixture.whenStable();

    expect(component.submitting).toBe(false);
    expect(component.errorMessage).toContain('Could not reach the server.');
    expect(component.verificationSucceeded).toBe(false);
  });
});
