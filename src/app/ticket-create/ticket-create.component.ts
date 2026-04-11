import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { Select } from 'primeng/select';
import { MessageService } from 'primeng/api';
import { AuthService } from '../services/auth.service';
import { TicketService } from '../services/ticket.service';

@Component({
    selector: 'app-ticket-create',
    standalone: true,
    imports: [CommonModule, FormsModule, Card, Button, InputText, Textarea, Select],
    templateUrl: './ticket-create.component.html',
    styleUrl: './ticket-create.component.css'
})
export class TicketCreateComponent implements OnInit {
    title = '';
    description = '';
    assignedTo = '';
    selectedStatus = 'Pendiente';
    selectedPriority = 'Media 🟡';
    dueDate = '';
    statusOptions = ['Pendiente', 'En progreso', 'Revisión'].map(s => ({ label: s, value: s }));
    priorities: { label: string; value: string }[] = [];

    constructor(private auth: AuthService, private ticketService: TicketService, private router: Router, private msg: MessageService) { }

    ngOnInit(): void {
        this.priorities = this.ticketService.getPriorities().map(p => ({ label: p.label, value: p.value }));
    }

    create(): void {
        if (!this.title.trim()) {
            this.msg.add({ severity: 'warn', summary: 'Atención', detail: 'El título es obligatorio', life: 3000 }); return;
        }
        const user = this.auth.user;
        const gid = this.auth.groupId ?? 1;
        const today = new Date().toISOString().split('T')[0];
        const ticket = this.ticketService.addTicket({
            title: this.title.trim(), description: this.description.trim(),
            status: this.selectedStatus as any, assignedTo: this.assignedTo, assignedToId: 0,
            createdBy: user?.full_name ?? '', createdById: user?.id ?? 0,
            priority: this.selectedPriority, priorityLabel: this.priorities.find(p => p.value === this.selectedPriority)?.label ?? '',
            createdDate: today, dueDate: this.dueDate || today, groupId: gid,
            comments: [], history: [{ action: 'Ticket creado', user: user?.full_name ?? '', date: today }]
        });
        this.msg.add({ severity: 'success', summary: '¡Creado!', detail: `Ticket #${ticket.id} creado`, life: 2000 });
        setTimeout(() => this.router.navigate(['/ticket', ticket.id]), 1000);
    }

    cancel(): void { this.router.navigate(['/dashboard']); }
}
