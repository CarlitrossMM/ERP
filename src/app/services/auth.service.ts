import { Injectable } from '@angular/core';

export interface Permission {
    key: string;
    label: string;
}

export interface AppUser {
    id: number;
    username: string;
    email: string;
    password: string;
    fullName: string;
    address: string;
    birthDate: string;
    phone: string;
    role: 'superAdmin' | 'userNormal';
    permissions: string[];
    groups: number[];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private currentUser: AppUser | null = null;
    private selectedGroupId: number | null = null;

    private readonly users: AppUser[] = [
        {
            id: 1,
            username: 'superAdmin',
            email: 'admin@erp.com',
            password: 'Admin@1234',
            fullName: 'Carlos Méndez Administrador',
            address: 'Av. Reforma 500, CDMX',
            birthDate: '10/05/1990',
            phone: '5551234567',
            role: 'superAdmin',
            permissions: [
                'profile:view', 'profile:edit',
                'group:view', 'group:add', 'group:edit', 'group:delete',
                'users:view', 'users:create', 'users:edit', 'users:delete', 'users:permissions'
            ],
            groups: [1, 2, 3]
        },
        {
            id: 2,
            username: 'userNormal',
            email: 'user@erp.com',
            password: 'User@12345',
            fullName: 'Ana López Fernández',
            address: 'Col. Centro 123, Guadalajara',
            birthDate: '22/08/1998',
            phone: '3319876543',
            role: 'userNormal',
            permissions: [
                'dashboard:view', 'kanban:view', 'tickets:view', 'tickets:create',
                'profile:view', 'profile:edit'
            ],
            groups: [1, 2]
        }
    ];

    get user(): AppUser | null { return this.currentUser; }
    get isLoggedIn(): boolean { return this.currentUser !== null; }
    get groupId(): number | null { return this.selectedGroupId; }

    login(username: string, password: string): AppUser | null {
        const found = this.users.find(u =>
            (u.username === username || u.email === username) && u.password === password
        );
        if (found) {
            this.currentUser = { ...found };
            console.log('%c✅ Login exitoso', 'color: #4CAF50; font-weight: bold; font-size: 14px;');
            console.log(`%cUsuario: ${found.fullName} (${found.role})`, 'color: #2E7D32;');
            return this.currentUser;
        }
        console.log('%c❌ Login fallido', 'color: #f44336; font-weight: bold; font-size: 14px;');
        return null;
    }

    logout(): void {
        this.currentUser = null;
        this.selectedGroupId = null;
        console.log('%c🔒 Sesión cerrada', 'color: #FF9800; font-weight: bold;');
    }

    selectGroup(groupId: number): void {
        this.selectedGroupId = groupId;
        console.log(`%c📂 Grupo seleccionado: ${groupId}`, 'color: #2196F3; font-weight: bold;');
    }

    hasPermission(permission: string): boolean {
        return this.currentUser?.permissions.includes(permission) ?? false;
    }

    hasAnyPermission(permissions: string[]): boolean {
        return permissions.some(p => this.hasPermission(p));
    }

    isSuperAdmin(): boolean {
        return this.currentUser?.role === 'superAdmin';
    }

    getAllUsers(): AppUser[] {
        return this.users.map(u => ({ ...u }));
    }
}
