import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';

export interface UserPermission {
    permissionName: string;
    groupId: string | null;
}

// ── Hierarchical permission mapping ──
// A "manage" permission implies all its child permissions
const PERMISSION_HIERARCHY: Record<string, string[]> = {
    'groups:manage': ['group:add', 'group:edit', 'group:delete'],
    'users:manage': ['user:create', 'user:edit', 'user:delete'],
};

@Injectable({ providedIn: 'root' })
export class PermissionService {
    private db;
    private cache: Map<string, UserPermission[]> = new Map();

    constructor(private supa: SupabaseService) {
        this.db = this.supa.client;
    }

    // Load all permissions for a user (with group context)
    async loadPermissions(userId: string): Promise<UserPermission[]> {
        if (this.cache.has(userId)) return this.cache.get(userId)!;

        const { data } = await this.db
            .from('user_permissions')
            .select('group_id, permissions:permission_id(name)')
            .eq('user_id', userId);

        if (!data) return [];
        const perms: UserPermission[] = data.map((row: any) => ({
            permissionName: row.permissions?.name ?? '',
            groupId: row.group_id
        })).filter((p: UserPermission) => p.permissionName);

        this.cache.set(userId, perms);
        return perms;
    }

    // Check if user has permission (optionally scoped to a group)
    // Supports hierarchical permissions automatically
    async hasPermission(userId: string, permission: string, groupId?: string): Promise<boolean> {
        const perms = await this.loadPermissions(userId);

        // Direct match
        const directMatch = perms.some(p =>
            p.permissionName === permission &&
            (!groupId || !p.groupId || p.groupId === groupId)
        );
        if (directMatch) return true;

        // Hierarchical match: check if user has a "manage" permission that implies this one
        for (const [manageKey, children] of Object.entries(PERMISSION_HIERARCHY)) {
            if (children.includes(permission)) {
                const hasManage = perms.some(p =>
                    p.permissionName === manageKey &&
                    (!groupId || !p.groupId || p.groupId === groupId)
                );
                if (hasManage) return true;
            }
        }

        return false;
    }

    // Synchronous check from a flat permission list (for UI - cached session)
    hasPermissionSync(userPermissions: string[], permission: string): boolean {
        // Direct match
        if (userPermissions.includes(permission)) return true;

        // Hierarchical match
        for (const [manageKey, children] of Object.entries(PERMISSION_HIERARCHY)) {
            if (children.includes(permission) && userPermissions.includes(manageKey)) {
                return true;
            }
        }
        return false;
    }

    // Check if user has any of the given permissions (with hierarchy)
    hasAnyPermissionSync(userPermissions: string[], permissions: string[]): boolean {
        return permissions.some(p => this.hasPermissionSync(userPermissions, p));
    }

    // Get all unique permission names for a user (flat list for UI)
    // Expands hierarchical permissions into their children
    async getPermissionNames(userId: string): Promise<string[]> {
        const perms = await this.loadPermissions(userId);
        const names = new Set(perms.map(p => p.permissionName));

        // Expand hierarchical permissions
        for (const [manageKey, children] of Object.entries(PERMISSION_HIERARCHY)) {
            if (names.has(manageKey)) {
                children.forEach(c => names.add(c));
            }
        }

        return [...names];
    }

    // Get permissions scoped to a specific group
    async getPermissionsForGroup(userId: string, groupId: string): Promise<string[]> {
        const perms = await this.loadPermissions(userId);
        const filtered = perms
            .filter(p => !p.groupId || p.groupId === groupId)
            .map(p => p.permissionName);

        // Expand hierarchical
        const result = new Set(filtered);
        for (const [manageKey, children] of Object.entries(PERMISSION_HIERARCHY)) {
            if (result.has(manageKey)) {
                children.forEach(c => result.add(c));
            }
        }
        return [...result];
    }

    // Clear cache (on login/logout)
    clearCache(): void {
        this.cache.clear();
    }
}
