
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route, state) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  const utilisateur = authService.getCurrentUser();

  // Vérifier si l'utilisateur est connecté
  if (!utilisateur) {

    console.warn(
      'Session absente ou invalide. Route demandée :',
      state.url
    );

    return router.createUrlTree(['/login'], {
      queryParams: {
        returnUrl: state.url
      }
    });
  }

  // Récupérer les rôles autorisés
  const rolesAutorises = route.data['roles'] as string[] | undefined;

  // Vérifier les autorisations
  if (
    rolesAutorises &&
    rolesAutorises.length > 0 &&
    !authService.hasRole(rolesAutorises)
  ) {

    console.warn(
      'Accès refusé pour le rôle :',
      utilisateur.role,
      'Route :',
      state.url
    );

    return router.createUrlTree(['/accueil']);
  }

  return true;
};
