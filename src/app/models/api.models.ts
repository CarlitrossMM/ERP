// ── Standard API Response ──
export interface ApiResponse<T = any> {
    statusCode: number;
    intOpCode: string;
    data: T;
}

// ── intOpCode Mapping ──
export const OP_CODES = {
    // Users
    USER_SUCCESS: 'SxUS200',
    USER_ERROR: 'ExUS400',
    USER_UNAUTHORIZED: 'ExUS401',
    USER_FORBIDDEN: 'ExUS403',

    // Tickets
    TICKET_SUCCESS: 'SxTK200',
    TICKET_ERROR: 'ExTK400',

    // Groups
    GROUP_SUCCESS: 'SxGR200',
    GROUP_ERROR: 'ExGR400',

    // System
    RATE_LIMITED: 'ExSY429',
    SERVER_ERROR: 'ExSY500',
} as const;

// ── Permission → Operation Mapping ──
// Uses EXACT permission names from DB
export const PERMISSION_MAP: Record<string, string> = {
    // Tickets (plural prefix)
    'createTicket': 'tickets:add',
    'moveTicket': 'tickets:move',
    'viewTickets': 'tickets:view',
    'editTicket': 'tickets:edit',

    // Groups (singular for CRUD, plural for manage)
    'createGroup': 'group:add',
    'editGroup': 'group:edit',
    'deleteGroup': 'group:delete',
    'manageGroups': 'groups:manage',

    // Users (singular for CRUD, plural for manage)
    'createUser': 'user:create',
    'editUser': 'user:edit',
    'deleteUser': 'user:delete',
    'manageUsers': 'users:manage',
};

// ── Simulated Token ──
export interface AuthToken {
    userId: string;
    email: string;
    fullName: string;
    exp: number; // Unix timestamp (ms)
}

// ── Helper to build responses ──
export function apiSuccess<T>(data: T, opCode: string): ApiResponse<T> {
    return { statusCode: 200, intOpCode: opCode, data };
}

export function apiError(message: string, opCode: string, statusCode = 400): ApiResponse<string> {
    return { statusCode, intOpCode: opCode, data: message };
}
