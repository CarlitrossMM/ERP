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
    isAdmin = false;
    groupName = '';
    tickets: Ticket[] = [];
    stats = { total: 0, pending: 0, inProgress: 0, done: 0, blocked: 0, review: 0 };
    recentTickets: Ticket[] = [];

    adminStats = { totalGroups: 0, totalUsers: 0, totalTickets: 0 };
    topGroups: { name: string; ticketCount: number }[] = [];

    constructor(public auth: AuthService, private ticketService: TicketService, private groupService: GroupService, private router: Router) { }

    async ngOnInit(): Promise<void> {
        this.isAdmin = this.auth.hasPermission('admin:dashboard');

        if (this.isAdmin) {
            await this.loadAdminDashboard();
        } else {
            this.loadUserDashboard();
        }
    }

    private async loadAdminDashboard(): Promise<void> {
        const allGroups = this.groupService.getGroups();
        let allUsers: any[] = [];
        try { allUsers = await this.auth.getAllUsers(); } catch { }

        const allTickets: Ticket[] = [];
        const ticketIds = new Set<number>();
        for (const g of allGroups) {
            for (const t of this.ticketService.getTicketsByGroup(g.id)) {
                if (!ticketIds.has(t.id)) { ticketIds.add(t.id); allTickets.push(t); }
            }
        }

        this.adminStats = {
            totalGroups: allGroups.length,
            totalUsers: allUsers.length,
            totalTickets: allTickets.length
        };

        this.stats = {
            total: allTickets.length,
            pending: allTickets.filter(t => t.status === 'Pendiente').length,
            inProgress: allTickets.filter(t => t.status === 'En progreso').length,
            done: allTickets.filter(t => t.status === 'Hecho').length,
            blocked: allTickets.filter(t => t.status === 'Bloqueado').length,
            review: allTickets.filter(t => t.status === 'Revisión').length
        };

        this.topGroups = allGroups.map(g => ({
            name: g.name,
            ticketCount: this.ticketService.getTicketsByGroup(g.id).length
        })).sort((a, b) => b.ticketCount - a.ticketCount);

        this.recentTickets = allTickets.slice(0, 5);
    }

    private loadUserDashboard(): void {
        if (!this.auth.user) return;
        const userGroups = this.auth.user.groups || [];
        this.groupName = userGroups.length > 0 ? userGroups.map(g => g.name).join(', ') : 'Sin grupo';

        const ticketIds = new Set<number>();
        const allTickets: Ticket[] = [];
        for (const g of userGroups) {
            for (const t of this.ticketService.getTicketsByGroup(g.id)) {
                if (!ticketIds.has(t.id)) { ticketIds.add(t.id); allTickets.push(t); }
            }
        }
        this.tickets = allTickets;
        this.stats = {
            total: this.tickets.length,
            pending: this.tickets.filter(t => t.status === 'Pendiente').length,
            inProgress: this.tickets.filter(t => t.status === 'En progreso').length,
            done: this.tickets.filter(t => t.status === 'Hecho').length,
            blocked: this.tickets.filter(t => t.status === 'Bloqueado').length,
            review: this.tickets.filter(t => t.status === 'Revisión').length
        };
        this.recentTickets = this.tickets.slice(0, 5);
    }

    goToKanban() { this.router.navigate(['/kanban']); }
    goToTicketList() { this.router.navigate(['/tickets']); }
    goToCreate() { this.router.navigate(['/ticket-create']); }
    goToGroupManage() { this.router.navigate(['/group-manage']); }
    goToUserManage() { this.router.navigate(['/user-manage']); }
    openTicket(id: number) { this.router.navigate(['/ticket', id]); }

    getSeverity(status: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        switch (status) {
            case 'Hecho': return 'success'; case 'En progreso': return 'info'; case 'Pendiente': return 'warn';
            case 'Bloqueado': return 'danger'; case 'Revisión': return 'secondary'; default: return undefined;
        }
    }
}
