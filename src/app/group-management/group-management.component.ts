import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { TableModule } from 'primeng/table';
import { Dialog } from 'primeng/dialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { AuthService } from '../services/auth.service';
import { GroupService, GroupData } from '../services/group.service';

@Component({
    selector: 'app-group-management',
    standalone: true,
    imports: [CommonModule, FormsModule, Card, Button, InputText, Textarea, TableModule, Dialog, ConfirmDialog],
    providers: [ConfirmationService],
    templateUrl: './group-management.component.html',
    styleUrl: './group-management.component.css'
})
export class GroupManagementComponent implements OnInit {
    groups: GroupData[] = [];
    selectedGroup: GroupData | null = null;

    showCreateDialog = false;
    newGroupName = '';
    newGroupDesc = '';

    showEditDialog = false;
    editName = '';
    editDesc = '';

    canAdd = false;
    canEdit = false;
    canDelete = false;
    loading = false;
    private cdr = inject(ChangeDetectorRef);

    constructor(
        public auth: AuthService,
        private groupService: GroupService,
        private router: Router,
        private msg: MessageService,
        private confirm: ConfirmationService
    ) { }

    async ngOnInit(): Promise<void> {
        if (!this.auth.hasAnyPermission(['group:add', 'group:edit', 'group:delete', 'groups:manage'])) {
            this.router.navigate(['/dashboard']);
            return;
        }
        this.canAdd = this.auth.hasPermission('group:add');
        this.canEdit = this.auth.hasPermission('group:edit');
        this.canDelete = this.auth.hasPermission('group:delete');
        await this.loadGroups();
    }

    async loadGroups(): Promise<void> {
        this.loading = true;
        try { this.groups = await this.groupService.getGroups(); }
        finally { 
            this.loading = false; 
            this.cdr.detectChanges();
        }
    }

    openCreateDialog(): void {
        this.newGroupName = '';
        this.newGroupDesc = '';
        this.showCreateDialog = true;
    }

    async createGroup(): Promise<void> {
        if (!this.newGroupName.trim()) {
            this.msg.add({ severity: 'warn', summary: 'Atención', detail: 'El nombre es obligatorio', life: 3000 });
            return;
        }
        const result = await this.groupService.addGroup(this.newGroupName.trim(), this.newGroupDesc.trim());
        if (result) {
            await this.loadGroups();
            this.showCreateDialog = false;
            this.msg.add({ severity: 'success', summary: 'Creado', detail: `Grupo "${this.newGroupName.trim()}" creado`, life: 2000 });
        } else {
            this.msg.add({ severity: 'error', summary: 'Error', detail: 'No se pudo crear el grupo', life: 3000 });
        }
        this.cdr.detectChanges();
    }

    async selectGroup(group: GroupData): Promise<void> {
        this.selectedGroup = await this.groupService.getGroupById(group.id) ?? null;
        this.editName = this.selectedGroup?.name ?? '';
        this.editDesc = this.selectedGroup?.description ?? '';
        this.showEditDialog = true;
    }

    async saveGroup(): Promise<void> {
        if (!this.selectedGroup) return;
        const updated: GroupData = { ...this.selectedGroup, name: this.editName, description: this.editDesc };
        const ok = await this.groupService.updateGroup(updated);
        if (ok) {
            await this.loadGroups();
            this.showEditDialog = false;
            this.msg.add({ severity: 'success', summary: 'Actualizado', detail: 'Grupo actualizado correctamente', life: 2000 });
        }
    }

    deleteGroup(group: GroupData): void {
        this.confirm.confirm({
            message: `¿Estás seguro de eliminar el grupo "${group.name}"?`,
            header: 'Confirmar eliminación',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sí, eliminar',
            rejectLabel: 'Cancelar',
            accept: async () => {
                await this.groupService.deleteGroup(group.id);
                await this.loadGroups();
                if (this.selectedGroup?.id === group.id) {
                    this.selectedGroup = null;
                    this.showEditDialog = false;
                }
                this.msg.add({ severity: 'success', summary: 'Eliminado', detail: `Grupo "${group.name}" eliminado`, life: 2000 });
            }
        });
    }
}
