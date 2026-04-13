import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { AuthService } from '../services/auth.service';
import { TicketService } from '../services/ticket.service';
import { GroupService } from '../services/group.service';
@Component({
    selector: 'app-group-select',
    standalone: true,
    imports: [CommonModule, Card, Button, Tag, TableModule],
    templateUrl: './group-select.component.html',
    styleUrl: './group-select.component.css'
})
export class GroupSelectComponent implements OnInit {
    groups: { id: string; name: string; description: string; ticketCount: number }[] = [];
    private cdr = inject(ChangeDetectorRef);

    constructor(
        public auth: AuthService,
        private ticketService: TicketService,
        private groupService: GroupService,
        private router: Router
    ) { }

    async ngOnInit(): Promise<void> {
        if (!this.auth.user) { this.router.navigate(['/login']); return; }
        const userGroups = await this.groupService.getUserGroups(this.auth.user.id);
        this.groups = [];
        for (const g of userGroups) {
            const tickets = await this.ticketService.getTicketsByGroup(g.id);
            this.groups.push({ ...g, ticketCount: tickets.length });
        }
        this.cdr.detectChanges();
    }

    viewGroup(groupId: string): void {
        this.router.navigate(['/group', groupId]);
    }
}
