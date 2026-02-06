import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { PRODUCT_ROUTES } from './features/products/products.routes';
import { publicGuard } from './core/auth/public.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'home'
  },
  {
    path: 'home',
    pathMatch: 'full',
    redirectTo: 'productos'
  },
  {
    path: 'login',
    canActivate:[publicGuard],
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'productos',
    canActivate: [authGuard],
    children: PRODUCT_ROUTES
  },
  {
    path: 'forbidden',
    loadComponent: () => import('./features/forbidden/forbidden.component').then((m) => m.ForbiddenComponent)
  },
  {
    path: '**',
    redirectTo: 'productos'
  }
];
