import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { Select } from 'primeng/select';
import { AuthService } from '../services/auth.service';
import { TicketService, Ticket } from '../services/ticket.service';

@Component({
    selector: 'app-ticket-list',
    standalone: true,
    imports: [CommonModule, FormsModule, Card, Button, Tag, TableModule, Select],
    templateUrl: './ticket-list.component.html',
    styleUrl: './ticket-list.component.css'
})
export class TicketListComponent implements OnInit {
    tickets: Ticket[] = [];
    filteredTickets: Ticket[] = [];
    statusOptions = [{ label: 'Todos', value: '' }, { label: 'Pendiente', value: 'Pendiente' }, { label: 'En progreso', value: 'En progreso' }, { label: 'Revisión', value: 'Revisión' }, { label: 'Hecho', value: 'Hecho' }, { label: 'Bloqueado', value: 'Bloqueado' }];
    priorityOptions = [{ label: 'Todas', value: '' }, { label: 'Alta 🔴', value: 'Alta 🔴' }, { label: 'Media 🟡', value: 'Media 🟡' }, { label: 'Baja 🟢', value: 'Baja 🟢' }];
    selectedStatus = '';
    selectedPriority = '';
    activeFilter = 'all';
    private cdr = inject(ChangeDetectorRef);

    constructor(
        private auth: AuthService, 
        private ticketService: TicketService, 
        private router: Router
    ) { }

    async ngOnInit(): Promise<void> {
        const gid = this.auth.groupId;
        if (!gid) { this.router.navigate(['/groups']); return; }
        this.tickets = await this.ticketService.getTicketsByGroup(gid);
        this.filteredTickets = [...this.tickets];
        this.cdr.detectChanges();
    }

    applyFilters(): void {
        let result = [...this.tickets];
        const uid = this.auth.user?.id ?? '';
        if (this.activeFilter === 'mine') result = result.filter(t => t.assignedToId === uid);
        if (this.activeFilter === 'unassigned') result = result.filter(t => !t.assignedToId);
        if (this.activeFilter === 'high') result = result.filter(t => t.priority === 'Alta 🔴');
        if (this.selectedStatus) result = result.filter(t => t.status === this.selectedStatus);
        if (this.selectedPriority) result = result.filter(t => t.priority === this.selectedPriority);
        this.filteredTickets = result;
    }

    setQuickFilter(f: string) { this.activeFilter = f; this.applyFilters(); }
    openTicket(id: string) { this.router.navigate(['/ticket', id]); }
    goCreate() { this.router.navigate(['/ticket-create']); }

    getSeverity(s: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        switch (s) { case 'Hecho': return 'success'; case 'En progreso': return 'info'; case 'Pendiente': return 'warn'; case 'Bloqueado': return 'danger'; default: return 'secondary'; }
    }
}
