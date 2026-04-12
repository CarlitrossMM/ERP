import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Tag } from 'primeng/tag';
import { AuthService } from '../services/auth.service';
import { TicketService, Ticket } from '../services/ticket.service';

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [CommonModule, Card, Tag],
    templateUrl: './home.component.html',
    styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
    fullName = '';
    group = '';
    myTickets: Ticket[] = [];
    stats = { open: 0, inProgress: 0, done: 0 };

    constructor(private auth: AuthService, private ticketService: TicketService, private router: Router) { }

    async ngOnInit(): Promise<void> {
        if (!this.auth.user) { this.router.navigate(['/login']); return; }
        this.fullName = this.auth.user.full_name;
        this.myTickets = await this.ticketService.getTicketsByUser(this.auth.user.id);
        this.stats.open = this.myTickets.filter(t => t.status === 'Pendiente').length;
        this.stats.inProgress = this.myTickets.filter(t => t.status === 'En progreso').length;
        this.stats.done = this.myTickets.filter(t => t.status === 'Hecho').length;
        this.group = (this.auth.user.groups ?? []).map(g => g.name).join(', ') || 'Sin grupo';
    }

    getPrioritySeverity(p: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        if (p === 'Alta 🔴') return 'danger';
        if (p === 'Media 🟡') return 'info';
        if (p === 'Baja 🟢') return 'success';
        return 'secondary';
    }

    getStatusSeverity(s: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        switch (s) { case 'Hecho': return 'success'; case 'En progreso': return 'info'; case 'Pendiente': return 'warn'; case 'Bloqueado': return 'danger'; default: return 'secondary'; }
    }
}
