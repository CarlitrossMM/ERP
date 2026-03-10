import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Tag } from 'primeng/tag';
import { AuthService } from '../services/auth.service';
import { TicketService, Ticket } from '../services/ticket.service';

@Component({
    selector: 'app-user',
    standalone: true,
    imports: [CommonModule, Card, Tag],
    templateUrl: './user.component.html',
    styleUrl: './user.component.css'
})
export class UserComponent implements OnInit {
    userData: any = {};
    myTickets: Ticket[] = [];
    stats = { open: 0, inProgress: 0, done: 0 };

    constructor(private auth: AuthService, private ticketService: TicketService, private router: Router) { }

    ngOnInit(): void {
        if (!this.auth.user) { this.router.navigate(['/login']); return; }
        this.userData = { ...this.auth.user };
        this.myTickets = this.ticketService.getTicketsByUser(this.auth.user.id);
        this.stats.open = this.myTickets.filter(t => t.status === 'Pendiente').length;
        this.stats.inProgress = this.myTickets.filter(t => t.status === 'En progreso').length;
        this.stats.done = this.myTickets.filter(t => t.status === 'Hecho').length;
        console.log('%c👤 Perfil cargado', 'color: #4CAF50; font-weight: bold;');
    }

    getStatusSeverity(s: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        switch (s) { case 'Hecho': return 'success'; case 'En progreso': return 'info'; case 'Pendiente': return 'warn'; case 'Bloqueado': return 'danger'; default: return 'secondary'; }
    }
}
