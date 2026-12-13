import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_BASE_URL } from './api-config';
import { AuthApiService, CSRF_HEADER_NAME } from './auth';

export const backendCredentialsInterceptor: HttpInterceptorFn = (
  request,
  next,
) => {
  const requestUrl = new URL(request.url, API_BASE_URL);
  const apiOrigin = new URL(API_BASE_URL).origin;
  if (
    requestUrl.origin !== apiOrigin ||
    !requestUrl.pathname.startsWith('/api/')
  ) {
    return next(request);
  }

  const credentialedRequest = request.clone({ withCredentials: true });
  const auth = inject(AuthApiService);
  const router = inject(Router);

  const clearExpiredSession = (error: unknown) => {
    if (
      error instanceof HttpErrorResponse &&
      (error.status === 401 ||
        (error.status === 403 && request.method.toUpperCase() === 'GET')) &&
      requestUrl.pathname !== '/api/auth/login'
    ) {
      auth.clearCurrentUser();
      if (
        router.url.startsWith('/dashboard') ||
        router.url.startsWith('/workspace')
      ) {
        void router.navigateByUrl('/auth');
      }
    }

    return throwError(() => error);
  };

  if (
    ['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(request.method.toUpperCase())
  ) {
    return next(credentialedRequest).pipe(catchError(clearExpiredSession));
  }

  return auth.loadCsrfToken().pipe(
    switchMap((token) => {
      return next(
        credentialedRequest.clone({
          setHeaders: { [CSRF_HEADER_NAME]: token },
        }),
      );
    }),
    catchError(clearExpiredSession),
  );
};
