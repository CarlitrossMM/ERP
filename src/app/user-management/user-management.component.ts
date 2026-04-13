import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { Dialog } from 'primeng/dialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Checkbox } from 'primeng/checkbox';
import { Password } from 'primeng/password';
import { AuthService, AppUser } from '../services/auth.service';


@Component({
    selector: 'app-user-management',
    standalone: true,
    imports: [CommonModule, FormsModule, Card, Button, InputText, TableModule, Dialog, ConfirmDialog, Checkbox, Password],
    providers: [ConfirmationService],
    templateUrl: './user-management.component.html',
    styleUrl: './user-management.component.css'
})
export class UserManagementComponent implements OnInit {
    users: AppUser[] = [];
    displayDialog = false;
    dialogTitle = '';
    isNew = false;
    loading = false;
    currentUser: any = {};
    allPermissions: { id: string; name: string }[] = [];
    allGroups: { id: string; name: string; description: string }[] = [];
    private cdr = inject(ChangeDetectorRef);

    constructor(
        private auth: AuthService,
        private router: Router,
        private msg: MessageService,
        private confirm: ConfirmationService
    ) { }

    async ngOnInit(): Promise<void> {
        if (!this.auth.hasAnyPermission(['users:manage', 'user:create', 'user:edit', 'user:delete'])) { this.router.navigate(['/dashboard']); return; }
        this.loading = true;
        try {
            this.allPermissions = await this.auth.getAllPermissions();
            this.allGroups = await this.auth.getAllGroups();
            await this.loadUsers();
        } finally { this.loading = false; }
    }

    async loadUsers(): Promise<void> {
        this.users = await this.auth.getAllUsers();
        this.cdr.detectChanges();
    }

    openNew(): void {
        this.currentUser = {
            id: '', username: '', email: '', password: '', full_name: '',
            permissions: ['tickets:view'], groupIds: []
        };
        this.isNew = true;
        this.dialogTitle = 'Nuevo Usuario';
        this.displayDialog = true;
    }

    editUser(user: AppUser): void {
        this.currentUser = {
            ...user,
            permissions: [...user.permissions],
            groupIds: user.groups.map(g => g.id)
        };
        this.isNew = false;
        this.dialogTitle = 'Editar Usuario';
        this.displayDialog = true;
    }

    async saveUser(): Promise<void> {
        if (!this.currentUser.username || !this.currentUser.email) {
            this.msg.add({ severity: 'warn', summary: 'Atención', detail: 'Completa usuario y email', life: 3000 });
            return;
        }
        if (this.isNew && !this.currentUser.password) {
            this.msg.add({ severity: 'warn', summary: 'Atención', detail: 'La contraseña es obligatoria', life: 3000 });
            return;
        }

        this.loading = true;
        try {
            if (this.isNew) {
                const result = await this.auth.addUser({
                    username: this.currentUser.username,
                    email: this.currentUser.email,
                    password: this.currentUser.password,
                    full_name: this.currentUser.full_name || this.currentUser.username,
                    permissions: [...this.currentUser.permissions],
                    groupIds: [...this.currentUser.groupIds]
                });
                if (result.success) {
                    this.msg.add({ severity: 'success', summary: 'Creado', detail: `Usuario "${this.currentUser.username}" creado`, life: 3000 });
                } else {
                    this.msg.add({ severity: 'error', summary: 'Error', detail: result.error || 'No se pudo crear', life: 4000 });
                    return;
                }
            } else {
                await this.auth.updateUser(this.currentUser.id, {
                    username: this.currentUser.username,
                    email: this.currentUser.email,
                    full_name: this.currentUser.full_name,
                    permissions: [...this.currentUser.permissions],
                    groupIds: [...this.currentUser.groupIds]
                });
                this.msg.add({ severity: 'success', summary: 'Actualizado', detail: `Usuario "${this.currentUser.username}" actualizado`, life: 2000 });
            }
            await this.loadUsers();
            this.displayDialog = false;
        } finally { 
            this.loading = false; 
            this.cdr.detectChanges();
        }
    }

    deleteUser(user: AppUser): void {
        this.confirm.confirm({
            message: `¿Eliminar al usuario "${user.full_name}"?`,
            header: 'Confirmar', icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sí', rejectLabel: 'No',
            accept: async () => {
                await this.auth.deleteUser(user.id);
                await this.loadUsers();
                this.msg.add({ severity: 'success', summary: 'Eliminado', detail: 'Usuario eliminado', life: 2000 });
                this.cdr.detectChanges();
            }
        });
    }

    togglePermission(permName: string): void {
        const idx = this.currentUser.permissions.indexOf(permName);
        if (idx >= 0) this.currentUser.permissions.splice(idx, 1);
        else this.currentUser.permissions.push(permName);
    }

    toggleGroup(groupId: string): void {
        const idx = this.currentUser.groupIds.indexOf(groupId);
        if (idx >= 0) this.currentUser.groupIds.splice(idx, 1);
        else this.currentUser.groupIds.push(groupId);
    }

    hasPerm(name: string): boolean { return this.currentUser.permissions?.includes(name) ?? false; }
    hasGroup(id: string): boolean { return this.currentUser.groupIds?.includes(id) ?? false; }
}
