import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { ApiGatewayService } from './api-gateway.service';
import { ApiResponse, apiSuccess, apiError, OP_CODES } from '../models/api.models';

export interface GroupData {
    id: string;
    name: string;
    description: string;
}

@Injectable({ providedIn: 'root' })
export class GroupService {
    private db;

    constructor(private supa: SupabaseService, private gateway: ApiGatewayService) {
        this.db = this.supa.client;
    }

    // ───── Get all groups ─────
    async getGroups(): Promise<GroupData[]> {
        const resp = await this.gateway.execute('/groups', 'GET', async () => {
            const { data, error } = await this.db.from('groups').select('id, name, description');
            if (error) return apiError(error.message, OP_CODES.GROUP_ERROR);
            return apiSuccess(data ?? [], OP_CODES.GROUP_SUCCESS);
        });
        return resp.statusCode === 200 ? (resp.data as unknown as GroupData[]) : [];
    }

    // ───── Get group by ID ─────
    async getGroupById(id: string): Promise<GroupData | undefined> {
        const resp = await this.gateway.execute('/groups/' + id, 'GET', async () => {
            const { data, error } = await this.db.from('groups').select('id, name, description').eq('id', id).single();
            if (error || !data) return apiError('Grupo no encontrado', OP_CODES.GROUP_ERROR);
            return apiSuccess(data, OP_CODES.GROUP_SUCCESS);
        });
        return resp.statusCode === 200 ? (resp.data as unknown as GroupData) : undefined;
    }

    // ───── Get user's groups ─────
    async getUserGroups(userId: string): Promise<GroupData[]> {
        const resp = await this.gateway.execute('/groups/user/' + userId, 'GET', async () => {
            const { data, error } = await this.db.from('user_groups')
                .select('groups:group_id(id, name, description)')
                .eq('user_id', userId);
            if (error) return apiError(error.message, OP_CODES.GROUP_ERROR);
            const groups = (data || []).map((r: any) => r.groups).filter(Boolean);
            return apiSuccess(groups, OP_CODES.GROUP_SUCCESS);
        });
        return resp.statusCode === 200 ? (resp.data as unknown as GroupData[]) : [];
    }

    // ───── Create group ─────
    async addGroup(name: string, description: string): Promise<GroupData | null> {
        const resp = await this.gateway.execute('/groups', 'POST', async () => {
            if (!name.trim()) return apiError('El nombre es obligatorio', OP_CODES.GROUP_ERROR);
            const { data, error } = await this.db.from('groups')
                .insert([{ name: name.trim(), description: description.trim() }])
                .select('id, name, description').single();
            if (error || !data) return apiError(error?.message ?? 'Error al crear grupo', OP_CODES.GROUP_ERROR);
            return apiSuccess(data, OP_CODES.GROUP_SUCCESS);
        }, ['groups:manage', 'group:add']);
        return resp.statusCode === 200 ? (resp.data as unknown as GroupData) : null;
    }

    // ───── Update group ─────
    async updateGroup(group: GroupData): Promise<boolean> {
        const resp = await this.gateway.execute('/groups/' + group.id, 'PUT', async () => {
            const { error } = await this.db.from('groups')
                .update({ name: group.name, description: group.description })
                .eq('id', group.id);
            if (error) return apiError(error.message, OP_CODES.GROUP_ERROR);
            return apiSuccess({ message: 'Grupo actualizado' }, OP_CODES.GROUP_SUCCESS);
        }, ['groups:manage', 'group:edit']);
        return resp.statusCode === 200;
    }

    // ───── Delete group ─────
    async deleteGroup(groupId: string): Promise<boolean> {
        const resp = await this.gateway.execute('/groups/' + groupId, 'DELETE', async () => {
            await this.db.from('user_groups').delete().eq('group_id', groupId);
            await this.db.from('user_permissions').delete().eq('group_id', groupId);
            const { error } = await this.db.from('groups').delete().eq('id', groupId);
            if (error) return apiError(error.message, OP_CODES.GROUP_ERROR);
            return apiSuccess({ message: 'Grupo eliminado' }, OP_CODES.GROUP_SUCCESS);
        }, ['groups:manage', 'group:delete']);
        return resp.statusCode === 200;
    }

    // ───── Helpers used by dashboard ─────
    async getTotalGroups(): Promise<number> {
        const groups = await this.getGroups();
        return groups.length;
    }
}
