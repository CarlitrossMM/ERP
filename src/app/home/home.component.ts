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

    ngOnInit(): void {
        if (!this.auth.user) { this.router.navigate(['/login']); return; }
        this.fullName = this.auth.user.full_name;
        const userTickets = this.ticketService.getTicketsByUser(this.auth.user.id);
        this.myTickets = userTickets;
        this.stats.open = userTickets.filter(t => t.status === 'Pendiente').length;
        this.stats.inProgress = userTickets.filter(t => t.status === 'En progreso').length;
        this.stats.done = userTickets.filter(t => t.status === 'Hecho').length;
        this.group = 'Equipo Dev, Soporte';
        console.log('%c🏠 Home cargado', 'color: #4CAF50; font-weight: bold;');
    }

    getPrioritySeverity(p: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        if (['紧急', '非常高'].includes(p)) return 'danger';
        if (p === '高') return 'warn';
        if (p === '中') return 'info';
        return 'secondary';
    }

    getStatusSeverity(s: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        switch (s) { case 'Hecho': return 'success'; case 'En progreso': return 'info'; case 'Pendiente': return 'warn'; case 'Bloqueado': return 'danger'; default: return 'secondary'; }
    }
}
