import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { PermissionService } from './permission.service';
import { ApiResponse, AuthToken, apiError, OP_CODES } from '../models/api.models';

const RATE_LIMIT = 100;       // max requests
const RATE_WINDOW = 60_000;   // 1 minute in ms
const TOKEN_KEY = 'erp_token';

@Injectable({ providedIn: 'root' })
export class ApiGatewayService {
    private requestLog: { ts: number }[] = [];
    private db;

    constructor(private supa: SupabaseService, private permService: PermissionService) {
        this.db = this.supa.client;
    }

    // ───────── Main execute method ─────────
    async execute<T>(
        endpoint: string,
        method: string,
        action: () => Promise<T>,
        requiredPermission?: string | string[],
        groupId?: string
    ): Promise<ApiResponse<T>> {
        const start = Date.now();

        // 1. Validate authentication
        const token = this.getToken();
        if (!token) {
            await this.logRequest(endpoint, method, null, 401, start);
            return apiError('No autenticado', OP_CODES.USER_UNAUTHORIZED, 401) as any;
        }

        // 2. Validate token expiration
        if (Date.now() > token.exp) {
            this.clearToken();
            await this.logRequest(endpoint, method, token.userId, 401, start);
            return apiError('Sesión expirada', OP_CODES.USER_UNAUTHORIZED, 401) as any;
        }

        // 3. Rate limiting
        if (this.isRateLimited()) {
            await this.logRequest(endpoint, method, token.userId, 429, start);
            return apiError('Demasiadas solicitudes. Intenta en un minuto.', OP_CODES.RATE_LIMITED, 429) as any;
        }

        // 4. Permission validation (with hierarchy support)
        if (requiredPermission) {
            const reqPerms = Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission];
            let authorized = false;
            for (const p of reqPerms) {
                if (await this.permService.hasPermission(token.userId, p, groupId)) {
                    authorized = true;
                    break;
                }
            }
            if (!authorized) {
                await this.logRequest(endpoint, method, token.userId, 403, start);
                return apiError('No tienes permisos para esta acción', OP_CODES.USER_FORBIDDEN, 403) as any;
            }
        }

        // 5. Execute action
        try {
            const result = await action();
            await this.logRequest(endpoint, method, token.userId, 200, start);
            return result as any;
        } catch (err: any) {
            await this.logRequest(endpoint, method, token.userId, 500, start);
            return apiError(err?.message ?? 'Error interno', OP_CODES.SERVER_ERROR, 500) as any;
        }
    }

    // ───────── Public execute (no auth required, for login/register) ─────────
    async executePublic<T>(
        endpoint: string,
        method: string,
        action: () => Promise<T>
    ): Promise<ApiResponse<T>> {
        const start = Date.now();
        if (this.isRateLimited()) {
            await this.logRequest(endpoint, method, null, 429, start);
            return apiError('Demasiadas solicitudes', OP_CODES.RATE_LIMITED, 429) as any;
        }
        try {
            const result = await action();
            await this.logRequest(endpoint, method, null, 200, start);
            return result as any;
        } catch (err: any) {
            await this.logRequest(endpoint, method, null, 500, start);
            return apiError(err?.message ?? 'Error interno', OP_CODES.SERVER_ERROR, 500) as any;
        }
    }

    // ───────── Token management ─────────
    saveToken(token: AuthToken): void {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(TOKEN_KEY, JSON.stringify(token));
        }
    }

    getToken(): AuthToken | null {
        if (typeof localStorage === 'undefined') return null;
        try {
            const raw = localStorage.getItem(TOKEN_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch { return null; }
    }

    clearToken(): void {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(TOKEN_KEY);
        }
    }

    // ───────── Rate limiting ─────────
    private isRateLimited(): boolean {
        const now = Date.now();
        this.requestLog = this.requestLog.filter(r => now - r.ts < RATE_WINDOW);
        if (this.requestLog.length >= RATE_LIMIT) return true;
        this.requestLog.push({ ts: now });
        return false;
    }

    // ───────── Logging ─────────
    private async logRequest(endpoint: string, method: string, userId: string | null, status: number, startTime: number): Promise<void> {
        const responseTime = Date.now() - startTime;
        try {
            await this.db.from('api_logs').insert([{
                endpoint, method, user_id: userId, status,
                created_at: new Date().toISOString()
            }]);
            await this.db.from('api_metrics').insert([{
                endpoint, response_time: responseTime,
                created_at: new Date().toISOString()
            }]);
        } catch {
            // Silently fail — logging should never break the app
        }
    }
}
