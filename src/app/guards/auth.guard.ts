import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (auth.isLoggedIn) return true;
    router.navigate(['/login']);
    return false;
};

export function permissionGuard(...requiredPermissions: string[]): CanActivateFn {
    return () => {
        const auth = inject(AuthService);
        const router = inject(Router);
        if (auth.hasAnyPermission(requiredPermissions)) return true;
        router.navigate(['/dashboard']);
        return false;
    };
}
