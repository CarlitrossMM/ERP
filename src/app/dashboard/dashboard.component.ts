import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { AuthService } from '../services/auth.service';
import { TicketService, Ticket } from '../services/ticket.service';
import { GroupService } from '../services/group.service';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, Card, Button, Tag],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
    groupName = '';
    tickets: Ticket[] = [];
    stats = { total: 0, pending: 0, inProgress: 0, done: 0, blocked: 0, review: 0 };
    recentTickets: Ticket[] = [];
    llmModel = 'GPT-4o Turbo';

    constructor(public auth: AuthService, private ticketService: TicketService, private groupService: GroupService, private router: Router) { }

    ngOnInit(): void {
        const gid = this.auth.groupId;
        if (!gid) { this.router.navigate(['/groups']); return; }
        const group = this.groupService.getGroupById(gid);
        this.groupName = group?.name ?? '';
        this.tickets = this.ticketService.getTicketsByGroup(gid);
        this.stats = {
            total: this.tickets.length,
            pending: this.tickets.filter(t => t.status === 'Pendiente').length,
            inProgress: this.tickets.filter(t => t.status === 'En progreso').length,
            done: this.tickets.filter(t => t.status === 'Hecho').length,
            blocked: this.tickets.filter(t => t.status === 'Bloqueado').length,
            review: this.tickets.filter(t => t.status === 'Revisión').length
        };
        this.recentTickets = this.tickets.slice(0, 5);
        console.log('%c📊 Dashboard cargado', 'color: #4CAF50; font-weight: bold;');
    }

    goToKanban() { this.router.navigate(['/kanban']); }
    goToTicketList() { this.router.navigate(['/tickets']); }
    goToCreate() { this.router.navigate(['/ticket-create']); }
    openTicket(id: number) { this.router.navigate(['/ticket', id]); }

    getSeverity(status: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        switch (status) {
            case 'Hecho': return 'success'; case 'En progreso': return 'info'; case 'Pendiente': return 'warn';
            case 'Bloqueado': return 'danger'; case 'Revisión': return 'secondary'; default: return undefined;
        }
    }
}
