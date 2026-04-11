import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';

export interface AppUser {
    id: number;
    username: string;
    email: string;
    password?: string;
    full_name: string;
    address: string;
    phone: string;
    birth_date: string;
    permissions: string[];
    groups: { id: number; name: string; description: string }[];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private currentUser: AppUser | null = null;
    private selectedGroupId: number | null = null;
    private db;

    constructor(private supa: SupabaseService) {
        this.db = this.supa.client;
        this.restoreSession();
    }

    // ───── Getters ─────
    get user(): AppUser | null { return this.currentUser; }
    get isLoggedIn(): boolean { return this.currentUser !== null; }
    get groupId(): number | null { return this.selectedGroupId; }

    // ───── Login ─────
    async login(email: string, password: string): Promise<AppUser | null> {
        const { data, error } = await this.db
            .from('users')
            .select('*')
            .eq('email', email)
            .eq('password', password)
            .single();

        if (error || !data) {
            console.log('%c❌ Login fallido', 'color: #f44336; font-weight: bold;');
            return null;
        }

        const user: AppUser = {
            id: data.id,
            username: data.username,
            email: data.email,
            full_name: data.full_name,
            address: data.address || '',
            phone: data.phone || '',
            birth_date: data.birth_date || '',
            permissions: [],
            groups: []
        };

        user.permissions = await this.loadPermissions(user.id);
        user.groups = await this.loadGroups(user.id);

        this.currentUser = user;
        this.saveSession();
        console.log('%c✅ Login exitoso', 'color: #4CAF50; font-weight: bold; font-size: 14px;');
        return user;
    }

    // ───── Register ─────
    async register(data: {
        username: string; email: string; password: string;
        full_name: string; address: string; phone: string; birth_date: string;
    }): Promise<{ success: boolean; error?: string }> {
        const { error } = await this.db.from('users').insert([{
            username: data.username,
            email: data.email,
            password: data.password,
            full_name: data.full_name,
            address: data.address,
            phone: data.phone,
            birth_date: data.birth_date
        }]);
        if (error) {
            if (error.message?.includes('duplicate') || error.code === '23505') {
                return { success: false, error: 'El email o username ya está registrado' };
            }
            return { success: false, error: error.message };
        }
        return { success: true };
    }

    // ───── Profile Update ─────
    async updateProfile(updates: { full_name: string; address: string; phone: string }): Promise<boolean> {
        if (!this.currentUser) return false;
        const { error } = await this.db
            .from('users')
            .update({ full_name: updates.full_name, address: updates.address, phone: updates.phone })
            .eq('id', this.currentUser.id);
        if (error) return false;
        this.currentUser.full_name = updates.full_name;
        this.currentUser.address = updates.address;
        this.currentUser.phone = updates.phone;
        this.saveSession();
        return true;
    }

    // ───── Change Password ─────
    async changePassword(newPassword: string): Promise<boolean> {
        if (!this.currentUser) return false;
        const { error } = await this.db
            .from('users')
            .update({ password: newPassword })
            .eq('id', this.currentUser.id);
        return !error;
    }

    // ───── Permissions ─────
    private async loadPermissions(userId: number): Promise<string[]> {
        const { data } = await this.db
            .from('user_permissions')
            .select('permissions:permission_id(name)')
            .eq('user_id', userId);
        if (!data) return [];
        return data.map((row: any) => row.permissions?.name).filter(Boolean);
    }

    // ───── Groups ─────
    private async loadGroups(userId: number): Promise<{ id: number; name: string; description: string }[]> {
        const { data } = await this.db
            .from('user_groups')
            .select('groups:group_id(id, name, description)')
            .eq('user_id', userId);
        if (!data) return [];
        return data.map((row: any) => row.groups).filter(Boolean);
    }

    // ───── Session Persistence ─────
    private saveSession(): void {
        if (typeof localStorage === 'undefined') return;
        if (this.currentUser) {
            localStorage.setItem('erp_user', JSON.stringify(this.currentUser));
        }
    }

    private restoreSession(): void {
        if (typeof localStorage === 'undefined') return;
        try {
            const stored = localStorage.getItem('erp_user');
            if (stored) {
                this.currentUser = JSON.parse(stored);
                console.log('%c🔄 Sesión restaurada', 'color: #2196F3; font-weight: bold;');
            }
        } catch { this.currentUser = null; }
    }

    // ───── Logout ─────
    logout(): void {
        this.currentUser = null;
        this.selectedGroupId = null;
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('erp_user');
        }
        console.log('%c🔒 Sesión cerrada', 'color: #FF9800; font-weight: bold;');
    }

    // ───── Group Selection ─────
    selectGroup(groupId: number): void {
        this.selectedGroupId = groupId;
    }

    // ───── Permission Checks ─────
    hasPermission(permission: string): boolean {
        return this.currentUser?.permissions?.includes(permission) ?? false;
    }

    hasAnyPermission(permissions: string[]): boolean {
        return permissions.some(p => this.hasPermission(p));
    }

    isAdmin(): boolean {
        return this.hasAnyPermission(['admin:dashboard', 'users:create', 'group:add']);
    }

    // Keep for backward compat
    isSuperAdmin(): boolean {
        return this.isAdmin();
    }

    // ───── User Management (Admin) ─────
    async getAllUsers(): Promise<AppUser[]> {
        const { data } = await this.db.from('users').select('*');
        if (!data) return [];
        const users: AppUser[] = [];
        for (const u of data) {
            users.push({
                id: u.id,
                username: u.username,
                email: u.email,
                full_name: u.full_name,
                address: u.address || '',
                phone: u.phone || '',
                birth_date: u.birth_date || '',
                permissions: await this.loadPermissions(u.id),
                groups: await this.loadGroups(u.id)
            });
        }
        return users;
    }

    async addUser(userData: {
        username: string; email: string; password: string;
        full_name: string; permissions: string[]; groupIds: number[];
    }): Promise<{ success: boolean; error?: string }> {
        // Insert user
        const { data: newUser, error } = await this.db
            .from('users')
            .insert([{
                username: userData.username,
                email: userData.email,
                password: userData.password,
                full_name: userData.full_name
            }])
            .select('id')
            .single();
        if (error || !newUser) return { success: false, error: error?.message ?? 'Error al crear usuario' };

        // Insert permissions
        if (userData.permissions.length > 0) {
            const { data: perms } = await this.db
                .from('permissions')
                .select('id, name')
                .in('name', userData.permissions);
            if (perms && perms.length > 0) {
                await this.db.from('user_permissions').insert(
                    perms.map((p: any) => ({ user_id: newUser.id, permission_id: p.id }))
                );
            }
        }

        // Insert groups
        if (userData.groupIds.length > 0) {
            await this.db.from('user_groups').insert(
                userData.groupIds.map(gId => ({ user_id: newUser.id, group_id: gId }))
            );
        }

        return { success: true };
    }

    async updateUser(userId: number, updates: {
        username: string; email: string; full_name: string;
        permissions: string[]; groupIds: number[];
    }): Promise<boolean> {
        // Update base user
        await this.db.from('users')
            .update({ username: updates.username, email: updates.email, full_name: updates.full_name })
            .eq('id', userId);

        // Replace permissions: delete all, re-insert
        await this.db.from('user_permissions').delete().eq('user_id', userId);
        if (updates.permissions.length > 0) {
            const { data: perms } = await this.db
                .from('permissions')
                .select('id, name')
                .in('name', updates.permissions);
            if (perms && perms.length > 0) {
                await this.db.from('user_permissions').insert(
                    perms.map((p: any) => ({ user_id: userId, permission_id: p.id }))
                );
            }
        }

        // Replace groups: delete all, re-insert
        await this.db.from('user_groups').delete().eq('user_id', userId);
        if (updates.groupIds.length > 0) {
            await this.db.from('user_groups').insert(
                updates.groupIds.map(gId => ({ user_id: userId, group_id: gId }))
            );
        }

        return true;
    }

    async deleteUser(userId: number): Promise<boolean> {
        await this.db.from('user_permissions').delete().eq('user_id', userId);
        await this.db.from('user_groups').delete().eq('user_id', userId);
        const { error } = await this.db.from('users').delete().eq('id', userId);
        return !error;
    }

    // ───── Get all permissions (for admin UI) ─────
    async getAllPermissions(): Promise<{ id: number; name: string }[]> {
        const { data } = await this.db.from('permissions').select('id, name');
        return data ?? [];
    }

    // ───── Get all groups (for admin UI) ─────
    async getAllGroups(): Promise<{ id: number; name: string; description: string }[]> {
        const { data } = await this.db.from('groups').select('id, name, description');
        return data ?? [];
    }
}
