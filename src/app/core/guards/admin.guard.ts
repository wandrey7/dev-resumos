import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Garante que o perfil foi consultado no servidor antes de decidir.
  await authService.pronto;

  if (!authService.estaAutenticado) {
    return router.createUrlTree(['/login'], { queryParams: { redirectUrl: '/admin' } });
  }

  if (!authService.ehAdmin) {
    return router.createUrlTree(['/']);
  }

  return true;
};
