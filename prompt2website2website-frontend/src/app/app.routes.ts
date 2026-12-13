import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home';
import { DashboardComponent } from './pages/dashboard';
import { LoginComponent, authGuard } from './pages/login';
import { RegisterComponent } from './pages/register';
import { OtpComponent } from './pages/otp';
import { Workspace } from './pages/workspace/workspace';

export const routes: Routes = [
  { path: 'register', component: RegisterComponent },
  { path: 'verify-email', component: OtpComponent },
  { path: '', component: HomeComponent },
  { path: 'auth', component: LoginComponent },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard],
  },
  {
    path: 'workspace',
    component: Workspace,
    canActivate: [authGuard],
  },
  {
    path: 'workspace/:id',
    component: Workspace,
    canActivate: [authGuard],
  },
  { path: '**', redirectTo: '' },
];