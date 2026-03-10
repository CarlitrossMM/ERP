import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { AuthService } from '../services/auth.service';
import { GroupService, GroupData } from '../services/group.service';
import { TicketService } from '../services/ticket.service';

@Component({
    selector: 'app-group-select',
    standalone: true,
    imports: [CommonModule, Card],
    templateUrl: './group-select.component.html',
    styleUrl: './group-select.component.css'
})
export class GroupSelectComponent implements OnInit {
    groups: (GroupData & { ticketCount: number })[] = [];
    llmModel = 'GPT-4o Turbo';

    constructor(private auth: AuthService, private groupService: GroupService, private ticketService: TicketService, private router: Router) { }

    ngOnInit(): void {
        if (!this.auth.user) { this.router.navigate(['/login']); return; }
        const userGroups = this.groupService.getUserGroups(this.auth.user.id);
        this.groups = userGroups.map(g => ({ ...g, ticketCount: this.ticketService.getTicketsByGroup(g.id).length }));
        console.log('%c📂 Group Select cargado', 'color: #4CAF50; font-weight: bold;');
    }

    selectGroup(group: GroupData): void {
        this.auth.selectGroup(group.id);
        this.router.navigate(['/dashboard']);
    }
}
