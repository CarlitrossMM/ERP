import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { DragDropModule, CdkDragDrop, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { AuthService } from '../services/auth.service';
import { TicketService, Ticket } from '../services/ticket.service';

@Component({
    selector: 'app-kanban',
    standalone: true,
    imports: [CommonModule, Button, Tag, DragDropModule],
    templateUrl: './kanban.component.html',
    styleUrl: './kanban.component.css'
})
export class KanbanComponent implements OnInit {
    columns = [
        { status: 'Pendiente' as const, label: 'Pendiente', icon: 'pi pi-clock', color: '#fb8c00' },
        { status: 'En progreso' as const, label: 'En progreso', icon: 'pi pi-spin pi-spinner', color: '#42a5f5' },
        { status: 'Revisión' as const, label: 'Revisión', icon: 'pi pi-eye', color: '#ab47bc' },
        { status: 'Hecho' as const, label: 'Hecho', icon: 'pi pi-check-circle', color: '#66bb6a' }
    ];
    allTickets: Ticket[] = [];
    filteredTickets: Ticket[] = [];
    activeFilter = 'all';
    private cdr = inject(ChangeDetectorRef);

    constructor(private auth: AuthService, private ticketService: TicketService, private router: Router) { }

    async ngOnInit(): Promise<void> {
        const gid = this.auth.groupId;
        if (!gid) { this.router.navigate(['/groups']); return; }
        this.allTickets = await this.ticketService.getTicketsByGroup(gid);
        this.filteredTickets = [...this.allTickets];
        this.cdr.detectChanges();
    }

    getColumnTickets(status: string): Ticket[] { return this.filteredTickets.filter(t => t.status === status); }

    openTicket(id: string) { this.router.navigate(['/ticket', id]); }
    goCreate() { this.router.navigate(['/ticket-create']); }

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
        const t = this.allTickets.find(x => x.id === ticket.id);
        if (t) {
            const userId = this.auth.user?.id ?? '';
            const gid = this.auth.groupId ?? '';
            await this.ticketService.updateTicketStatus(t.id, newStatus, userId, gid);
            t.status = newStatus;
            t.history.push({ action: `Estado → ${newStatus}`, user: this.auth.user?.full_name ?? '', date: new Date().toISOString().split('T')[0] });
            this.applyFilter(this.activeFilter);
        }
    }

    applyFilter(filter: string): void {
        this.activeFilter = filter;
        const uid = this.auth.user?.id ?? '';
        switch (filter) {
            case 'mine': this.filteredTickets = this.allTickets.filter(t => t.assignedToId === uid); break;
            case 'unassigned': this.filteredTickets = this.allTickets.filter(t => !t.assignedToId); break;
            case 'high': this.filteredTickets = this.allTickets.filter(t => t.priority === 'Alta 🔴'); break;
            default: this.filteredTickets = [...this.allTickets]; break;
        }
    }

    getPrioritySeverity(p: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        if (p === 'Alta 🔴') return 'danger';
        if (p === 'Media 🟡') return 'info';
        if (p === 'Baja 🟢') return 'success';
        return 'secondary';
    }
}
