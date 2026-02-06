import { Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guard';

export const PRODUCT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./product-list/product-list.component').then((m) => m.ProductListComponent)
  },
  {
    path: 'nuevo',
    canActivate: [authGuard],
    data: { roles: ['Admin'] },
    loadComponent: () =>
      import('./product-form/product-form.component').then((m) => m.ProductFormComponent)
  },
  {
    path: ':id/editar',
    canActivate: [authGuard],
    data: { roles: ['Admin'] },
    loadComponent: () =>
      import('./product-form/product-form.component').then((m) => m.ProductFormComponent)
  }
];
