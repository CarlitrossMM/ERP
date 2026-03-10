import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { Dialog } from 'primeng/dialog';
import { Tag } from 'primeng/tag';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Checkbox } from 'primeng/checkbox';
import { AuthService, AppUser } from '../services/auth.service';

@Component({
    selector: 'app-user-management',
    standalone: true,
    imports: [CommonModule, FormsModule, Card, Button, InputText, TableModule, Dialog, Tag, ConfirmDialog, Checkbox],
    providers: [ConfirmationService],
    templateUrl: './user-management.component.html',
    styleUrl: './user-management.component.css'
})
export class UserManagementComponent implements OnInit {
    users: AppUser[] = [];
    displayDialog = false;
    dialogTitle = '';
    currentUser: any = {};
    allPermissions = [
        'dashboard:view', 'kanban:view', 'tickets:view', 'tickets:create', 'tickets:edit', 'tickets:delete',
        'profile:view', 'profile:edit',
        'group:view', 'group:add', 'group:edit', 'group:delete',
        'users:view', 'users:create', 'users:edit', 'users:delete', 'users:permissions'
    ];

    constructor(private auth: AuthService, private router: Router, private msg: MessageService, private confirm: ConfirmationService) { }

    ngOnInit(): void {
        if (!this.auth.isSuperAdmin()) { this.router.navigate(['/dashboard']); return; }
        this.users = this.auth.getAllUsers();
    }

    openNew(): void {
        this.currentUser = { id: 0, username: '', email: '', fullName: '', role: 'userNormal', permissions: [] };
        this.dialogTitle = 'Nuevo Usuario';
        this.displayDialog = true;
    }

    editUser(user: AppUser): void {
        this.currentUser = { ...user, permissions: [...user.permissions] };
        this.dialogTitle = 'Editar Usuario';
        this.displayDialog = true;
    }

    saveUser(): void {
        if (!this.currentUser.username || !this.currentUser.email) {
            this.msg.add({ severity: 'warn', summary: 'Atención', detail: 'Completa los campos requeridos', life: 3000 }); return;
        }
        this.displayDialog = false;
        this.msg.add({ severity: 'success', summary: 'Guardado', detail: `Usuario "${this.currentUser.username}" guardado`, life: 2000 });
    }

    deleteUser(user: AppUser): void {
        this.confirm.confirm({
            message: `¿Eliminar al usuario "${user.fullName}"?`,
            header: 'Confirmar', icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sí', rejectLabel: 'No',
            accept: () => {
                this.users = this.users.filter(u => u.id !== user.id);
                this.msg.add({ severity: 'success', summary: 'Eliminado', detail: `Usuario eliminado`, life: 2000 });
            }
        });
    }

    togglePermission(perm: string): void {
        const idx = this.currentUser.permissions.indexOf(perm);
        if (idx >= 0) this.currentUser.permissions.splice(idx, 1);
        else this.currentUser.permissions.push(perm);
    }

    hasPermission(perm: string): boolean { return this.currentUser.permissions?.includes(perm) ?? false; }
}
