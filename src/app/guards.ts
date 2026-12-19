import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from './auth.service';
import { Role } from './models';

export const guard = (roles: Role[]): CanActivateFn => async () => {
  const a = inject(Auth), r = inject(Router); await a.ready;
  const s = a.session();
  if (!s) return r.createUrlTree(['/connexion']);
  return roles.includes(s.role) ? true : r.createUrlTree([a.home()]);
};
