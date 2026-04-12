import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Tag } from 'primeng/tag';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { Dialog } from 'primeng/dialog';
import { MessageService } from 'primeng/api';
import { AuthService } from '../services/auth.service';
import { TicketService, Ticket } from '../services/ticket.service';

@Component({
    selector: 'app-user',
    standalone: true,
    imports: [CommonModule, FormsModule, Card, Tag, Button, InputText, Password, Dialog],
    templateUrl: './user.component.html',
    styleUrl: './user.component.css'
})
export class UserComponent implements OnInit {
    userData: any = {};
    myTickets: Ticket[] = [];
    stats = { open: 0, inProgress: 0, done: 0 };

    editing = false;
    editData = { full_name: '', address: '', phone: '' };

    showPasswordDialog = false;
    newPassword = '';
    confirmPassword = '';
    saving = false;

    constructor(
        private auth: AuthService,
        private ticketService: TicketService,
        private router: Router,
        private msg: MessageService
    ) { }

    async ngOnInit(): Promise<void> {
        if (!this.auth.user) { this.router.navigate(['/login']); return; }
        this.userData = { ...this.auth.user };
        this.myTickets = await this.ticketService.getTicketsByUser(this.auth.user.id);
        this.stats.open = this.myTickets.filter(t => t.status === 'Pendiente').length;
        this.stats.inProgress = this.myTickets.filter(t => t.status === 'En progreso').length;
        this.stats.done = this.myTickets.filter(t => t.status === 'Hecho').length;
    }

    startEdit(): void {
        this.editData = {
            full_name: this.userData.full_name,
            address: this.userData.address,
            phone: this.userData.phone
        };
        this.editing = true;
    }

    cancelEdit(): void { this.editing = false; }

    async saveProfile(): Promise<void> {
        this.saving = true;
        try {
            const ok = await this.auth.updateProfile(this.editData);
            if (ok) {
                this.userData = { ...this.auth.user };
                this.editing = false;
                this.msg.add({ severity: 'success', summary: 'Actualizado', detail: 'Perfil actualizado correctamente', life: 2000 });
            } else {
                this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudo actualizar', life: 3000 });
            }
        } finally { this.saving = false; }
    }

    openPasswordDialog(): void {
        this.newPassword = '';
        this.confirmPassword = '';
        this.showPasswordDialog = true;
    }

    async changePassword(): Promise<void> {
        if (this.newPassword.length < 10) {
            this.msg.add({ severity: 'warn', summary: 'Atención', detail: 'Mínimo 10 caracteres', life: 3000 });
            return;
        }
        if (this.newPassword !== this.confirmPassword) {
            this.msg.add({ severity: 'warn', summary: 'Atención', detail: 'Las contraseñas no coinciden', life: 3000 });
            return;
        }
        this.saving = true;
        try {
            const ok = await this.auth.changePassword(this.newPassword);
            if (ok) {
                this.showPasswordDialog = false;
                this.msg.add({ severity: 'success', summary: 'Actualizado', detail: 'Contraseña cambiada', life: 2000 });
            } else {
                this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cambiar la contraseña', life: 3000 });
            }
        } finally { this.saving = false; }
    }

    getStatusSeverity(s: string): "success" | "info" | "warn" | "danger" | "secondary" | undefined {
        switch (s) { case 'Hecho': return 'success'; case 'En progreso': return 'info'; case 'Pendiente': return 'warn'; case 'Bloqueado': return 'danger'; default: return 'secondary'; }
    }
}
