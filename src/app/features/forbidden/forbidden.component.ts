import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div class="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl ring-1 ring-slate-200">
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-red-700">Error 403</p>
        <h1 class="mt-2 text-2xl font-bold text-slate-900">No tienes permisos</h1>
        <p class="mt-2 text-sm text-slate-600">
          Tu rol actual no puede acceder a esta página protegida.
        </p>

        <div class="mt-6 flex justify-center gap-3">
          <a
            routerLink="/home"
            class="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Ir al Home
          </a>
          <a
            routerLink="/login"
            class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Ir al Login
          </a>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ForbiddenComponent {}
