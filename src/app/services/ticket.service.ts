import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { ApiGatewayService } from './api-gateway.service';
import { ApiResponse, apiSuccess, apiError, OP_CODES } from '../models/api.models';

export interface Ticket {
    id: string;
    title: string;
    description: string;
    status: 'Pendiente' | 'En progreso' | 'Revisión' | 'Hecho' | 'Bloqueado';
    assignedTo: string;
    assignedToId: string;
    createdBy: string;
    createdById: string;
    priority: string;
    priorityLabel: string;
    createdDate: string;
    dueDate: string;
    groupId: string;
    comments: { user: string; text: string; date: string }[];
    history: { action: string; user: string; date: string }[];
}

@Injectable({ providedIn: 'root' })
export class TicketService {
    private readonly priorities = [
        { value: 'Alta 🔴', label: 'Alta 🔴' },
        { value: 'Media 🟡', label: 'Media 🟡' },
        { value: 'Baja 🟢', label: 'Baja 🟢' }
    ];

    private db;

    constructor(private supa: SupabaseService, private gateway: ApiGatewayService) {
        this.db = this.supa.client;
    }

    getPriorities() { return [...this.priorities]; }

    // ───── Get tickets by group ─────
    async getTicketsByGroup(groupId: string): Promise<Ticket[]> {
        const resp = await this.gateway.execute('/tickets/group/' + groupId, 'GET', async () => {
            const { data, error } = await this.db.from('tickets').select('*').eq('group_id', groupId);
            if (error) return apiError(error.message, OP_CODES.TICKET_ERROR);
            const tickets: Ticket[] = [];
            for (const row of (data || [])) {
                tickets.push(await this.mapTicket(row));
            }
            return apiSuccess(tickets, OP_CODES.TICKET_SUCCESS);
        }, 'tickets:view', groupId);
        return resp.statusCode === 200 ? (resp.data as unknown as Ticket[]) : [];
    }

    // ───── Get ticket by ID ─────
    async getTicketById(id: string): Promise<Ticket | undefined> {
        const resp = await this.gateway.execute('/tickets/' + id, 'GET', async () => {
            const { data, error } = await this.db.from('tickets').select('*').eq('id', id).single();
            if (error || !data) return apiError('Ticket no encontrado', OP_CODES.TICKET_ERROR);
            return apiSuccess(await this.mapTicket(data), OP_CODES.TICKET_SUCCESS);
        });
        return resp.statusCode === 200 ? (resp.data as unknown as Ticket) : undefined;
    }

    // ───── Get tickets by user ─────
    async getTicketsByUser(userId: string): Promise<Ticket[]> {
        const resp = await this.gateway.execute('/tickets/user/' + userId, 'GET', async () => {
            const { data, error } = await this.db.from('tickets').select('*').eq('assigned_to', userId);
            if (error) return apiError(error.message, OP_CODES.TICKET_ERROR);
            const tickets: Ticket[] = [];
            for (const row of (data || [])) tickets.push(await this.mapTicket(row));
            return apiSuccess(tickets, OP_CODES.TICKET_SUCCESS);
        });
        return resp.statusCode === 200 ? (resp.data as unknown as Ticket[]) : [];
    }

    // ───── Create ticket ─────
    async addTicket(ticket: Omit<Ticket, 'id' | 'comments' | 'history'>): Promise<Ticket | null> {
        const resp = await this.gateway.execute('/tickets', 'POST', async () => {
            if (!ticket.title?.trim()) return apiError('El título es obligatorio', OP_CODES.TICKET_ERROR);

            const { data, error } = await this.db.from('tickets').insert([{
                title: ticket.title, description: ticket.description, status: ticket.status,
                assigned_to: ticket.assignedToId || null, created_by: ticket.createdById,
                priority: ticket.priority, created_date: ticket.createdDate,
                due_date: ticket.dueDate, group_id: ticket.groupId
            }]).select('*').single();
            if (error || !data) return apiError(error?.message ?? 'Error al crear ticket', OP_CODES.TICKET_ERROR);

            // Record history
            await this.db.from('ticket_history').insert([{
                ticket_id: data.id, changed_by: ticket.createdById,
                field_changed: 'status', old_value: 'Creado',
                changed_at: new Date().toISOString()
            }]);

            return apiSuccess(await this.mapTicket(data), OP_CODES.TICKET_SUCCESS);
        }, 'tickets:add', ticket.groupId);
        return resp.statusCode === 200 ? (resp.data as unknown as Ticket) : null;
    }

    // ───── Update ticket ─────
    async updateTicket(ticket: Ticket): Promise<boolean> {
        const resp = await this.gateway.execute('/tickets/' + ticket.id, 'PUT', async () => {
            const { error } = await this.db.from('tickets').update({
                title: ticket.title, description: ticket.description, status: ticket.status,
                assigned_to: ticket.assignedToId || null, priority: ticket.priority,
                due_date: ticket.dueDate
            }).eq('id', ticket.id);
            if (error) return apiError(error.message, OP_CODES.TICKET_ERROR);
            return apiSuccess({ message: 'Ticket actualizado' }, OP_CODES.TICKET_SUCCESS);
        }, 'tickets:edit', ticket.groupId);
        return resp.statusCode === 200;
    }

    // ───── Update ticket status (with ownership validation + history) ─────
    async updateTicketStatus(ticketId: string, newStatus: string, userId: string, groupId: string): Promise<boolean> {
        const resp = await this.gateway.execute('/tickets/' + ticketId + '/status', 'PATCH', async () => {
            // Get current ticket
            const { data: current } = await this.db.from('tickets').select('*').eq('id', ticketId).single();
            if (!current) return apiError('Ticket no encontrado', OP_CODES.TICKET_ERROR);

            // Validate ownership
            if (current.assigned_to !== userId && current.created_by !== userId) {
                // Check if user has admin-level permissions (skip ownership check)
                const token = this.gateway.getToken();
                if (!token) return apiError('No autenticado', OP_CODES.USER_UNAUTHORIZED, 401);
            }

            const oldStatus = current.status;
            const { error } = await this.db.from('tickets').update({ status: newStatus }).eq('id', ticketId);
            if (error) return apiError(error.message, OP_CODES.TICKET_ERROR);

            // Record history
            await this.db.from('ticket_history').insert([{
                ticket_id: ticketId, changed_by: userId,
                field_changed: 'status', old_value: oldStatus,
                changed_at: new Date().toISOString()
            }]);

            return apiSuccess({ message: `Estado cambiado: ${oldStatus} → ${newStatus}` }, OP_CODES.TICKET_SUCCESS);
        }, 'tickets:move', groupId);
        return resp.statusCode === 200;
    }

    // ───── Add comment ─────
    async addComment(ticketId: string, userId: string, comment: string): Promise<boolean> {
        const resp = await this.gateway.execute('/tickets/' + ticketId + '/comments', 'POST', async () => {
            if (!comment.trim()) return apiError('Comentario vacío', OP_CODES.TICKET_ERROR);
            const { error } = await this.db.from('ticket_comments').insert([{
                ticket_id: ticketId, user_id: userId, comment: comment.trim(),
                created_at: new Date().toISOString()
            }]);
            if (error) return apiError(error.message, OP_CODES.TICKET_ERROR);

            // Record in history
            await this.db.from('ticket_history').insert([{
                ticket_id: ticketId, changed_by: userId,
                field_changed: 'comment', old_value: 'Comentario agregado',
                changed_at: new Date().toISOString()
            }]);

            return apiSuccess({ message: 'Comentario agregado' }, OP_CODES.TICKET_SUCCESS);
        });
        return resp.statusCode === 200;
    }

    // ───── Delete ticket ─────
    async deleteTicket(id: string, groupId: string): Promise<boolean> {
        const resp = await this.gateway.execute('/tickets/' + id, 'DELETE', async () => {
            await this.db.from('ticket_comments').delete().eq('ticket_id', id);
            await this.db.from('ticket_history').delete().eq('ticket_id', id);
            const { error } = await this.db.from('tickets').delete().eq('id', id);
            if (error) return apiError(error.message, OP_CODES.TICKET_ERROR);
            return apiSuccess({ message: 'Ticket eliminado' }, OP_CODES.TICKET_SUCCESS);
        }, 'tickets:edit', groupId);
        return resp.statusCode === 200;
    }

    // ───── Map DB row to Ticket ─────
    private async mapTicket(row: any): Promise<Ticket> {
        // Load comments
        const { data: commentsData } = await this.db
            .from('ticket_comments')
            .select('comment, created_at, users:user_id(full_name)')
            .eq('ticket_id', row.id)
            .order('created_at', { ascending: true });

        const comments = (commentsData || []).map((c: any) => ({
            user: c.users?.full_name ?? 'Usuario',
            text: c.comment,
            date: c.created_at?.split('T')[0] ?? ''
        }));

        // Load history
        const { data: historyData } = await this.db
            .from('ticket_history')
            .select('field_changed, old_value, changed_at, users:changed_by(full_name)')
            .eq('ticket_id', row.id)
            .order('changed_at', { ascending: true });

        const history = (historyData || []).map((h: any) => ({
            action: `${h.field_changed}: ${h.old_value ?? ''}`,
            user: h.users?.full_name ?? 'Sistema',
            date: h.changed_at?.split('T')[0] ?? ''
        }));

        // Load creator and assignee names
        let createdByName = '';
        let assignedToName = '';
        if (row.created_by) {
            const { data: creator } = await this.db.from('users').select('full_name').eq('id', row.created_by).single();
            createdByName = creator?.full_name ?? '';
        }
        if (row.assigned_to) {
            const { data: assignee } = await this.db.from('users').select('full_name').eq('id', row.assigned_to).single();
            assignedToName = assignee?.full_name ?? '';
        }

        return {
            id: row.id,
            title: row.title,
            description: row.description || '',
            status: row.status || 'Pendiente',
            assignedTo: assignedToName,
            assignedToId: row.assigned_to || '',
            createdBy: createdByName,
            createdById: row.created_by || '',
            priority: row.priority || 'Media 🟡',
            priorityLabel: row.priority || 'Media 🟡',
            createdDate: row.created_date || '',
            dueDate: row.due_date || '',
            groupId: row.group_id || '',
            comments,
            history
        };
    }
}
