import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { Select } from 'primeng/select';
import { MessageService } from 'primeng/api';
import { AuthService } from '../services/auth.service';
import { TicketService, Ticket } from '../services/ticket.service';

@Component({
    selector: 'app-ticket-detail',
    standalone: true,
    imports: [CommonModule, FormsModule, Card, Button, Tag, InputText, Textarea, Select],
    templateUrl: './ticket-detail.component.html',
    styleUrl: './ticket-detail.component.css'
})
export class TicketDetailComponent implements OnInit {
    ticket!: Ticket;
    editing = false;
    newComment = '';
    statusOptions = ['Pendiente', 'En progreso', 'Revisión', 'Hecho', 'Bloqueado'].map(s => ({ label: s, value: s }));
    priorities: { label: string; value: string }[] = [];
    canEdit = false;
    canChangeStatus = false;
    loading = true;
    private cdr = inject(ChangeDetectorRef);

    constructor(
        private route: ActivatedRoute, 
        private router: Router, 
        private auth: AuthService, 
        private ticketService: TicketService, 
        private msg: MessageService
    ) { }

    async ngOnInit(): Promise<void> {
        this.priorities = this.ticketService.getPriorities().map(p => ({ label: p.label, value: p.value }));
        const id = this.route.snapshot.paramMap.get('id') ?? '';
        const t = await this.ticketService.getTicketById(id);
        if (!t) { this.router.navigate(['/dashboard']); return; }
        this.ticket = t;
        const uid = this.auth.user?.id ?? '';
        this.canEdit = this.ticket.createdById === uid || this.auth.isSuperAdmin();
        this.canChangeStatus = this.canEdit || this.ticket.assignedToId === uid;
        this.loading = false;
        this.cdr.detectChanges();
    }

    async saveEdit(): Promise<void> {
        this.ticket.history.push({ action: 'Ticket editado', user: this.auth.user?.full_name ?? '', date: new Date().toISOString().split('T')[0] });
        await this.ticketService.updateTicket(this.ticket);
        this.editing = false;
        this.msg.add({ severity: 'success', summary: 'Guardado', detail: 'Ticket actualizado', life: 2000 });
        this.cdr.detectChanges();
    }

    async addComment(): Promise<void> {
        if (!this.newComment.trim()) return;
        const userId = this.auth.user?.id ?? '';
        await this.ticketService.addComment(this.ticket.id, userId, this.newComment.trim());
        this.ticket.comments.push({ user: this.auth.user?.full_name ?? '', text: this.newComment.trim(), date: new Date().toISOString().split('T')[0] });
        this.ticket.history.push({ action: 'Comentario agregado', user: this.auth.user?.full_name ?? '', date: new Date().toISOString().split('T')[0] });
        this.newComment = '';
        this.msg.add({ severity: 'info', summary: 'Comentario', detail: 'Comentario agregado', life: 2000 });
        this.cdr.detectChanges();
    }

    async changeStatus(newStatus: string): Promise<void> {
        const oldStatus = this.ticket.status;
        const userId = this.auth.user?.id ?? '';
        await this.ticketService.updateTicketStatus(this.ticket.id, newStatus, userId, this.ticket.groupId);
        this.ticket.status = newStatus as Ticket['status'];
        this.ticket.history.push({ action: `Estado: ${oldStatus} → ${newStatus}`, user: this.auth.user?.full_name ?? '', date: new Date().toISOString().split('T')[0] });
        this.msg.add({ severity: 'success', summary: 'Estado', detail: `Cambiado a ${newStatus}`, life: 2000 });
    }

    goBack(): void { this.router.navigate(['/dashboard']); }

    getSeverity(s: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        switch (s) { case 'Hecho': return 'success'; case 'En progreso': return 'info'; case 'Pendiente': return 'warn'; case 'Bloqueado': return 'danger'; default: return 'secondary'; }
    }
}
