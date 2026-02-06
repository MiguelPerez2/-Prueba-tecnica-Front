import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.hasToken()) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url }
    });
  }

  const rolesFromRoute = route.data?.['roles'];
  const allowedRoles = Array.isArray(rolesFromRoute)
    ? rolesFromRoute.filter((role): role is string => typeof role === 'string')
    : [];

  if (allowedRoles.length > 0 && !authService.hasAnyRole(allowedRoles)) {
    return router.createUrlTree(['/forbidden']);
  }

  return true;
};
