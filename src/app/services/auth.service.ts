import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { ApiGatewayService } from './api-gateway.service';
import { PermissionService } from './permission.service';
import { ApiResponse, AuthToken, apiSuccess, apiError, OP_CODES } from '../models/api.models';

export interface AppUser {
    id: string;
    username: string;
    email: string;
    password?: string;
    full_name: string;
    address: string;
    phone: string;
    birth_date: string;
    permissions: string[];
    groups: { id: string; name: string; description: string }[];
}

const SESSION_KEY = 'erp_user';
const TOKEN_TTL = 8 * 60 * 60 * 1000; // 8 hours

@Injectable({ providedIn: 'root' })
export class AuthService {
    private currentUser: AppUser | null = null;
    private selectedGroupId: string | null = null;
    private db;

    constructor(
        private supa: SupabaseService,
        private gateway: ApiGatewayService,
        private permService: PermissionService
    ) {
        this.db = this.supa.client;
        this.restoreSession();
    }

    // ───── Getters ─────
    get user(): AppUser | null { return this.currentUser; }
    get isLoggedIn(): boolean { return this.currentUser !== null; }
    get groupId(): string | null { return this.selectedGroupId; }

    // ───── Login ─────
    async login(email: string, password: string): Promise<AppUser | null> {
        const resp: ApiResponse = await this.gateway.executePublic('/auth/login', 'POST', async () => {
            // Validate fields
            if (!email || !password) return apiError('Email y contraseña requeridos', OP_CODES.USER_ERROR);

            const { data, error } = await this.db
                .from('users')
                .select('*')
                .eq('email', email)
                .eq('password', password)
                .single();

            if (error || !data) return apiError('Credenciales incorrectas', OP_CODES.USER_ERROR);

            // Load permissions and groups
            const permissions = await this.permService.getPermissionNames(data.id);
            const groups = await this.loadGroups(data.id);

            const user: AppUser = {
                id: data.id,
                username: data.username,
                email: data.email,
                full_name: data.full_name,
                address: data.address || '',
                phone: data.phone || '',
                birth_date: data.birth_date || '',
                permissions,
                groups
            };

            // Generate simulated token
            const token: AuthToken = {
                userId: data.id,
                email: data.email,
                fullName: data.full_name,
                exp: Date.now() + TOKEN_TTL
            };
            this.gateway.saveToken(token);

            return apiSuccess(user, OP_CODES.USER_SUCCESS);
        });

        if (resp.statusCode === 200 && resp.data && typeof resp.data === 'object' && 'id' in resp.data) {
            this.currentUser = resp.data as AppUser;
            this.permService.clearCache();
            this.saveSession();
            return this.currentUser;
        }
        return null;
    }

    // ───── Register ─────
    async register(data: {
        username: string; email: string; password: string;
        full_name: string; address: string; phone: string; birth_date: string;
    }): Promise<{ success: boolean; error?: string }> {
        const resp: ApiResponse = await this.gateway.executePublic('/auth/register', 'POST', async () => {
            if (!data.email || !data.password || !data.username) {
                return apiError('Campos obligatorios faltantes', OP_CODES.USER_ERROR);
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(data.email)) {
                return apiError('Email inválido', OP_CODES.USER_ERROR);
            }

            const { error } = await this.db.from('users').insert([{
                username: data.username, email: data.email, password: data.password,
                full_name: data.full_name, address: data.address, phone: data.phone,
                birth_date: data.birth_date
            }]);
            if (error) {
                if (error.code === '23505') return apiError('El email o username ya está registrado', OP_CODES.USER_ERROR);
                return apiError(error.message, OP_CODES.USER_ERROR);
            }
            return apiSuccess({ message: 'Usuario registrado' }, OP_CODES.USER_SUCCESS);
        });
        return resp.statusCode === 200 ? { success: true } : { success: false, error: resp.data };
    }

    // ───── Profile Update ─────
    async updateProfile(updates: { full_name: string; address: string; phone: string }): Promise<boolean> {
        if (!this.currentUser) return false;
        const resp = await this.gateway.execute('/users/profile', 'PUT', async () => {
            const { error } = await this.db.from('users')
                .update({ full_name: updates.full_name, address: updates.address, phone: updates.phone })
                .eq('id', this.currentUser!.id);
            if (error) return apiError(error.message, OP_CODES.USER_ERROR);
            return apiSuccess(updates, OP_CODES.USER_SUCCESS);
        });
        if (resp.statusCode === 200) {
            this.currentUser.full_name = updates.full_name;
            this.currentUser.address = updates.address;
            this.currentUser.phone = updates.phone;
            this.saveSession();
            return true;
        }
        return false;
    }

    // ───── Change Password ─────
    async changePassword(newPassword: string): Promise<boolean> {
        if (!this.currentUser) return false;
        const resp = await this.gateway.execute('/users/password', 'PUT', async () => {
            if (newPassword.length < 6) return apiError('Contraseña muy corta', OP_CODES.USER_ERROR);
            const { error } = await this.db.from('users').update({ password: newPassword }).eq('id', this.currentUser!.id);
            if (error) return apiError(error.message, OP_CODES.USER_ERROR);
            return apiSuccess({ message: 'Contraseña actualizada' }, OP_CODES.USER_SUCCESS);
        });
        return resp.statusCode === 200;
    }

    // ───── Groups from user_groups ─────
    private async loadGroups(userId: string): Promise<{ id: string; name: string; description: string }[]> {
        const { data } = await this.db.from('user_groups')
            .select('groups:group_id(id, name, description)')
            .eq('user_id', userId);
        if (!data) return [];
        return data.map((row: any) => row.groups).filter(Boolean);
    }

    // ───── Session Persistence ─────
    private saveSession(): void {
        if (typeof localStorage === 'undefined') return;
        if (this.currentUser) localStorage.setItem(SESSION_KEY, JSON.stringify(this.currentUser));
    }

    private restoreSession(): void {
        if (typeof localStorage === 'undefined') return;
        try {
            const token = this.gateway.getToken();
            if (token && Date.now() > token.exp) {
                this.gateway.clearToken();
                localStorage.removeItem(SESSION_KEY);
                return;
            }
            const stored = localStorage.getItem(SESSION_KEY);
            if (stored) { this.currentUser = JSON.parse(stored); }
        } catch { this.currentUser = null; }
    }

    // ───── Logout ─────
    logout(): void {
        this.currentUser = null;
        this.selectedGroupId = null;
        this.gateway.clearToken();
        this.permService.clearCache();
        if (typeof localStorage !== 'undefined') localStorage.removeItem(SESSION_KEY);
    }

    // ───── Group Selection ─────
    selectGroup(groupId: string): void { this.selectedGroupId = groupId; }

    // ───── Permission Checks (sync from cached session, with hierarchy) ─────
    hasPermission(permission: string): boolean {
        return this.permService.hasPermissionSync(this.currentUser?.permissions ?? [], permission);
    }
    hasAnyPermission(permissions: string[]): boolean {
        return this.permService.hasAnyPermissionSync(this.currentUser?.permissions ?? [], permissions);
    }
    isAdmin(): boolean {
        return this.hasAnyPermission(['users:manage', 'groups:manage']);
    }
    isSuperAdmin(): boolean { return this.isAdmin(); }

    // ───── User Management (Admin) ─────
    async getAllUsers(): Promise<AppUser[]> {
        const resp = await this.gateway.execute('/users', 'GET', async () => {
            const { data, error } = await this.db.from('users').select('*');
            if (error) return apiError(error.message, OP_CODES.USER_ERROR);
            const users: AppUser[] = [];
            for (const u of (data || [])) {
                users.push({
                    id: u.id, username: u.username, email: u.email,
                    full_name: u.full_name, address: u.address || '', phone: u.phone || '',
                    birth_date: u.birth_date || '',
                    permissions: await this.permService.getPermissionNames(u.id),
                    groups: await this.loadGroups(u.id)
                });
            }
            return apiSuccess(users, OP_CODES.USER_SUCCESS);
        }, ['users:manage', 'user:create', 'user:edit', 'user:delete']);
        return resp.statusCode === 200 ? (resp.data as unknown as AppUser[]) : [];
    }

    async addUser(userData: {
        username: string; email: string; password: string;
        full_name: string; permissions: string[]; groupIds: string[];
    }): Promise<{ success: boolean; error?: string }> {
        const resp = await this.gateway.execute('/users', 'POST', async () => {
            if (!userData.username || !userData.email || !userData.password) {
                return apiError('Campos obligatorios faltantes', OP_CODES.USER_ERROR);
            }
            const { data: newUser, error } = await this.db.from('users')
                .insert([{ username: userData.username, email: userData.email, password: userData.password, full_name: userData.full_name }])
                .select('id').single();
            if (error || !newUser) return apiError(error?.message ?? 'Error al crear', OP_CODES.USER_ERROR);

            // Assign permissions
            if (userData.permissions.length > 0) {
                const { data: perms } = await this.db.from('permissions').select('id, name').in('name', userData.permissions);
                if (perms?.length) {
                    // Insert permissions for each group the user belongs to, or without group
                    const permInserts = perms.map((p: any) => ({ user_id: newUser.id, permission_id: p.id, group_id: null }));
                    await this.db.from('user_permissions').insert(permInserts);
                }
            }
            // Assign groups
            if (userData.groupIds.length > 0) {
                await this.db.from('user_groups').insert(userData.groupIds.map(gId => ({ user_id: newUser.id, group_id: gId })));
            }
            return apiSuccess({ id: newUser.id }, OP_CODES.USER_SUCCESS);
        }, ['users:manage', 'user:create']);
        return resp.statusCode === 200 ? { success: true } : { success: false, error: resp.data as unknown as string };
    }

    async updateUser(userId: string, updates: {
        username: string; email: string; full_name: string;
        permissions: string[]; groupIds: string[];
    }): Promise<boolean> {
        const resp = await this.gateway.execute('/users/' + userId, 'PUT', async () => {
            await this.db.from('users').update({ username: updates.username, email: updates.email, full_name: updates.full_name }).eq('id', userId);
            // Replace permissions
            await this.db.from('user_permissions').delete().eq('user_id', userId);
            if (updates.permissions.length > 0) {
                const { data: perms } = await this.db.from('permissions').select('id, name').in('name', updates.permissions);
                if (perms?.length) {
                    await this.db.from('user_permissions').insert(perms.map((p: any) => ({ user_id: userId, permission_id: p.id, group_id: null })));
                }
            }
            // Replace groups
            await this.db.from('user_groups').delete().eq('user_id', userId);
            if (updates.groupIds.length > 0) {
                await this.db.from('user_groups').insert(updates.groupIds.map(gId => ({ user_id: userId, group_id: gId })));
            }
            this.permService.clearCache();
            return apiSuccess({ message: 'Usuario actualizado' }, OP_CODES.USER_SUCCESS);
        }, ['users:manage', 'user:edit']);
        return resp.statusCode === 200;
    }

    async deleteUser(userId: string): Promise<boolean> {
        const resp = await this.gateway.execute('/users/' + userId, 'DELETE', async () => {
            await this.db.from('user_permissions').delete().eq('user_id', userId);
            await this.db.from('user_groups').delete().eq('user_id', userId);
            const { error } = await this.db.from('users').delete().eq('id', userId);
            if (error) return apiError(error.message, OP_CODES.USER_ERROR);
            return apiSuccess({ message: 'Usuario eliminado' }, OP_CODES.USER_SUCCESS);
        }, ['users:manage', 'user:delete']);
        return resp.statusCode === 200;
    }

    async getAllPermissions(): Promise<{ id: string; name: string }[]> {
        const { data } = await this.db.from('permissions').select('id, name');
        return data ?? [];
    }

    async getAllGroups(): Promise<{ id: string; name: string; description: string }[]> {
        const { data } = await this.db.from('groups').select('id, name, description');
        return data ?? [];
    }
}
