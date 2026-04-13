import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { DragDropModule, CdkDragDrop, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { AuthService } from '../services/auth.service';
import { TicketService, Ticket } from '../services/ticket.service';
import { GroupService } from '../services/group.service';

@Component({
    selector: 'app-group-view',
    standalone: true,
    imports: [CommonModule, Card, Button, Tag, TableModule, DragDropModule],
    templateUrl: './group-view.component.html',
    styleUrl: './group-view.component.css'
})
export class GroupViewComponent implements OnInit {
    group!: { id: string; name: string; description: string };
    tickets: Ticket[] = [];
    filteredTickets: Ticket[] = [];
    viewMode: 'table' | 'kanban' = 'table';
    activeFilter = 'all';

    private groupService = inject(GroupService);
    private cdr = inject(ChangeDetectorRef);

    columns = [
        { status: 'Pendiente' as const, label: 'Pendiente', icon: 'pi pi-clock', color: '#fb8c00' },
        { status: 'En progreso' as const, label: 'En progreso', icon: 'pi pi-spin pi-spinner', color: '#42a5f5' },
        { status: 'Revisión' as const, label: 'Revisión', icon: 'pi pi-eye', color: '#ab47bc' },
        { status: 'Hecho' as const, label: 'Hecho', icon: 'pi pi-check-circle', color: '#66bb6a' }
    ];

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        public auth: AuthService,
        private ticketService: TicketService
    ) { }

    async ngOnInit(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('id') ?? '';
        const g = await this.groupService.getGroupById(id);
        if (!g) { this.router.navigate(['/dashboard']); return; }
        this.group = g;
        this.auth.selectGroup(id);
        this.tickets = await this.ticketService.getTicketsByGroup(id);
        this.filteredTickets = [...this.tickets];
        this.cdr.detectChanges();
    }

    toggleView(mode: 'table' | 'kanban'): void { this.viewMode = mode; }

    getSeverity(status: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        switch (status) {
            case 'Hecho': return 'success'; case 'En progreso': return 'info'; case 'Pendiente': return 'warn';
            case 'Bloqueado': return 'danger'; case 'Revisión': return 'secondary'; default: return undefined;
        }
    }

    getPrioritySeverity(p: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        if (p === 'Alta 🔴') return 'danger';
        if (p === 'Media 🟡') return 'info';
        if (p === 'Baja 🟢') return 'success';
        return 'secondary';
    }

    openTicket(id: string) { this.router.navigate(['/ticket', id]); }
    goCreate() { this.router.navigate(['/ticket-create']); }

    getColumnTickets(status: string): Ticket[] { return this.filteredTickets.filter(t => t.status === status); }

    drop(event: CdkDragDrop<Ticket[]>, status: 'Pendiente' | 'En progreso' | 'Revisión' | 'Hecho'): void {
        if (event.previousContainer === event.container) {
            moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
        } else {
            const ticket = event.previousContainer.data[event.previousIndex];
            transferArrayItem(event.previousContainer.data, event.container.data, event.previousIndex, event.currentIndex);
            this.moveTicket(ticket, status);
        }
    }

    async moveTicket(ticket: Ticket, newStatus: 'Pendiente' | 'En progreso' | 'Revisión' | 'Hecho'): Promise<void> {
        const t = this.tickets.find(x => x.id === ticket.id);
        if (t) {
            const userId = this.auth.user?.id ?? '';
            await this.ticketService.updateTicketStatus(t.id, newStatus, userId, this.group.id);
            t.status = newStatus;
            t.history.push({ action: `Estado → ${newStatus}`, user: this.auth.user?.full_name ?? '', date: new Date().toISOString().split('T')[0] });
            this.applyFilter(this.activeFilter);
        }
    }

    applyFilter(filter: string): void {
        this.activeFilter = filter;
        const uid = this.auth.user?.id ?? '';
        switch (filter) {
            case 'mine': this.filteredTickets = this.tickets.filter(t => t.assignedToId === uid); break;
            case 'unassigned': this.filteredTickets = this.tickets.filter(t => !t.assignedToId); break;
            case 'high': this.filteredTickets = this.tickets.filter(t => t.priority === 'Alta 🔴'); break;
            default: this.filteredTickets = [...this.tickets]; break;
        }
    }
}
