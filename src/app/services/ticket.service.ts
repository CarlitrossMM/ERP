import { Injectable } from '@angular/core';

export interface Ticket {
    id: number;
    title: string;
    description: string;
    status: 'Pendiente' | 'En progreso' | 'Revisión' | 'Hecho' | 'Bloqueado';
    assignedTo: string;
    assignedToId: number;
    createdBy: string;
    createdById: number;
    priority: string;
    priorityLabel: string;
    createdDate: string;
    dueDate: string;
    groupId: number;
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

    private tickets: Ticket[] = [
        { id: 1, title: 'Diseñar mockups del dashboard', description: 'Crear los wireframes y mockups para el nuevo dashboard principal del sistema ERP.', status: 'Hecho', assignedTo: 'Ana López', assignedToId: 2, createdBy: 'Carlos Méndez', createdById: 1, priority: 'Alta 🔴', priorityLabel: 'Alta 🔴', createdDate: '2026-02-01', dueDate: '2026-02-15', groupId: 1, comments: [{ user: 'Carlos Méndez', text: 'Excelente trabajo con los mockups', date: '2026-02-14' }], history: [{ action: 'Ticket creado', user: 'Carlos Méndez', date: '2026-02-01' }, { action: 'Estado: Pendiente → Hecho', user: 'Ana López', date: '2026-02-14' }] },
        { id: 2, title: 'Implementar autenticación JWT', description: 'Configurar el módulo de autenticación con JWT para el backend del sistema.', status: 'En progreso', assignedTo: 'Carlos Méndez', assignedToId: 1, createdBy: 'Carlos Méndez', createdById: 1, priority: 'Alta 🔴', priorityLabel: 'Alta 🔴', createdDate: '2026-02-05', dueDate: '2026-02-20', groupId: 1, comments: [{ user: 'Ana López', text: '¿Necesitas ayuda con los tests?', date: '2026-02-10' }], history: [{ action: 'Ticket creado', user: 'Carlos Méndez', date: '2026-02-05' }, { action: 'Estado: Pendiente → En progreso', user: 'Carlos Méndez', date: '2026-02-08' }] },
        { id: 3, title: 'Corregir bug en formulario de registro', description: 'El formulario de registro no valida correctamente el campo de teléfono.', status: 'Pendiente', assignedTo: 'Ana López', assignedToId: 2, createdBy: 'Carlos Méndez', createdById: 1, priority: 'Media 🟡', priorityLabel: 'Media 🟡', createdDate: '2026-02-10', dueDate: '2026-03-01', groupId: 1, comments: [], history: [{ action: 'Ticket creado', user: 'Carlos Méndez', date: '2026-02-10' }] },
        { id: 4, title: 'Optimizar consultas de base de datos', description: 'Las consultas del módulo de reportes están lentas y necesitan optimización.', status: 'Bloqueado', assignedTo: 'Carlos Méndez', assignedToId: 1, createdBy: 'Ana López', createdById: 2, priority: 'Alta 🔴', priorityLabel: 'Alta 🔴', createdDate: '2026-02-12', dueDate: '2026-02-28', groupId: 1, comments: [{ user: 'Carlos Méndez', text: 'Esperando acceso al servidor de producción', date: '2026-02-15' }], history: [{ action: 'Ticket creado', user: 'Ana López', date: '2026-02-12' }, { action: 'Estado: En progreso → Bloqueado', user: 'Carlos Méndez', date: '2026-02-15' }] },
        { id: 5, title: 'Crear documentación del API', description: 'Documentar todos los endpoints del API REST con Swagger.', status: 'Revisión', assignedTo: 'Ana López', assignedToId: 2, createdBy: 'Carlos Méndez', createdById: 1, priority: 'Baja 🟢', priorityLabel: 'Baja 🟢', createdDate: '2026-02-14', dueDate: '2026-03-10', groupId: 1, comments: [], history: [{ action: 'Ticket creado', user: 'Carlos Méndez', date: '2026-02-14' }, { action: 'Estado: Pendiente → Revisión', user: 'Ana López', date: '2026-02-20' }] },
        { id: 6, title: 'Configurar CI/CD pipeline', description: 'Implementar pipeline de integración continua con GitHub Actions.', status: 'Pendiente', assignedTo: '', assignedToId: 0, createdBy: 'Carlos Méndez', createdById: 1, priority: 'Media 🟡', priorityLabel: 'Media 🟡', createdDate: '2026-02-18', dueDate: '2026-03-05', groupId: 1, comments: [], history: [{ action: 'Ticket creado', user: 'Carlos Méndez', date: '2026-02-18' }] },
        { id: 7, title: 'Rediseñar página de soporte', description: 'Actualizar la interfaz de la sección de soporte al nuevo diseño.', status: 'En progreso', assignedTo: 'Ana López', assignedToId: 2, createdBy: 'Ana López', createdById: 2, priority: 'Alta 🔴', priorityLabel: 'Alta 🔴', createdDate: '2026-02-20', dueDate: '2026-03-08', groupId: 2, comments: [], history: [{ action: 'Ticket creado', user: 'Ana López', date: '2026-02-20' }] },
        { id: 8, title: 'Revisar accesibilidad del portal', description: 'Auditar el portal de clientes para cumplir con estándares WCAG 2.1.', status: 'Pendiente', assignedTo: 'Carlos Méndez', assignedToId: 1, createdBy: 'Carlos Méndez', createdById: 1, priority: 'Baja 🟢', priorityLabel: 'Baja 🟢', createdDate: '2026-02-22', dueDate: '2026-03-15', groupId: 2, comments: [], history: [{ action: 'Ticket creado', user: 'Carlos Méndez', date: '2026-02-22' }] },
        { id: 9, title: 'Migrar componentes a PrimeNG', description: 'Reemplazar componentes legacy con PrimeNG en el módulo de reportes.', status: 'Hecho', assignedTo: 'Ana López', assignedToId: 2, createdBy: 'Carlos Méndez', createdById: 1, priority: 'Media 🟡', priorityLabel: 'Media 🟡', createdDate: '2026-01-15', dueDate: '2026-02-10', groupId: 3, comments: [{ user: 'Carlos Méndez', text: 'Buen trabajo, todo se ve limpio.', date: '2026-02-09' }], history: [{ action: 'Ticket creado', user: 'Carlos Méndez', date: '2026-01-15' }, { action: 'Estado: En progreso → Hecho', user: 'Ana López', date: '2026-02-09' }] },
        { id: 10, title: 'Implementar modo oscuro', description: 'Agregar soporte para modo oscuro en toda la aplicación.', status: 'Pendiente', assignedTo: '', assignedToId: 0, createdBy: 'Ana López', createdById: 2, priority: 'Baja 🟢', priorityLabel: 'Baja 🟢', createdDate: '2026-02-25', dueDate: '2026-03-20', groupId: 3, comments: [], history: [{ action: 'Ticket creado', user: 'Ana López', date: '2026-02-25' }] }
    ];

    getPriorities() { return [...this.priorities]; }

    getTicketsByGroup(groupId: number): Ticket[] {
        return this.tickets.filter(t => t.groupId === groupId).map(t => ({ ...t, comments: [...t.comments], history: [...t.history] }));
    }

    getTicketById(id: number): Ticket | undefined {
        const t = this.tickets.find(t => t.id === id);
        return t ? { ...t, comments: [...t.comments], history: [...t.history] } : undefined;
    }

    getTicketsByUser(userId: number): Ticket[] {
        return this.tickets.filter(t => t.assignedToId === userId).map(t => ({ ...t }));
    }

    addTicket(ticket: Omit<Ticket, 'id'>): Ticket {
        const newTicket = { ...ticket, id: Math.max(...this.tickets.map(t => t.id)) + 1 } as Ticket;
        this.tickets = [...this.tickets, newTicket];
        console.log('%c🎫 Ticket creado', 'color: #4CAF50; font-weight: bold;');
        return newTicket;
    }

    updateTicket(ticket: Ticket): void {
        const idx = this.tickets.findIndex(t => t.id === ticket.id);
        if (idx >= 0) { this.tickets[idx] = { ...ticket }; }
        console.log(`%c✏️ Ticket actualizado: #${ticket.id}`, 'color: #FF9800; font-weight: bold;');
    }

    deleteTicket(id: number): void {
        this.tickets = this.tickets.filter(t => t.id !== id);
        console.log(`%c🗑️ Ticket eliminado: #${id}`, 'color: #f44336; font-weight: bold;');
    }
}
