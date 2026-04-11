import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { AuthService } from '../services/auth.service';
import { TicketService } from '../services/ticket.service';

@Component({
    selector: 'app-group-select',
    standalone: true,
    imports: [CommonModule, Card, Button, Tag, TableModule],
    templateUrl: './group-select.component.html',
    styleUrl: './group-select.component.css'
})
export class GroupSelectComponent implements OnInit {
    groups: { id: number; name: string; description: string; ticketCount: number }[] = [];

    constructor(
        public auth: AuthService,
        private ticketService: TicketService,
        private router: Router
    ) { }

    ngOnInit(): void {
        if (!this.auth.user) { this.router.navigate(['/login']); return; }
        this.groups = (this.auth.user.groups || []).map(g => ({
            ...g,
            ticketCount: this.ticketService.getTicketsByGroup(g.id).length
        }));
    }

    viewGroup(groupId: number): void {
        this.router.navigate(['/group', groupId]);
    }
}
