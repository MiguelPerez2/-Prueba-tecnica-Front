import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import Swal from 'sweetalert2';
import { AuthService } from '../auth/auth.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401) {
          authService.logout();
        } else if (error.status === 403) {
          void Swal.fire({
            icon: 'warning',
            title: 'Acceso denegado',
            text: 'No tienes permisos'
          });
        } else if (error.status === 500) {
          void Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'Error del servidor'
          });
        }
      }

      return throwError(() => error);
    })
  );
};
