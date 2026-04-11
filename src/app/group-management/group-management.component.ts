import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { TableModule } from 'primeng/table';
import { Dialog } from 'primeng/dialog';
import { Tag } from 'primeng/tag';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { AuthService } from '../services/auth.service';
import { GroupService, GroupData } from '../services/group.service';

@Component({
    selector: 'app-group-management',
    standalone: true,
    imports: [CommonModule, FormsModule, Card, Button, InputText, Textarea, TableModule, Dialog, Tag, ConfirmDialog],
    providers: [ConfirmationService],
    templateUrl: './group-management.component.html',
    styleUrl: './group-management.component.css'
})
export class GroupManagementComponent implements OnInit {
    groups: GroupData[] = [];
    selectedGroup: GroupData | null = null;

    // Create dialog
    showCreateDialog = false;
    newGroupName = '';
    newGroupDesc = '';

    // Edit dialog
    showEditDialog = false;
    editName = '';
    editDesc = '';

    // Add member
    newMemberEmail = '';

    canAdd = false;
    canEdit = false;
    canDelete = false;

    constructor(
        public auth: AuthService,
        private groupService: GroupService,
        private router: Router,
        private msg: MessageService,
        private confirm: ConfirmationService
    ) { }

    ngOnInit(): void {
        if (!this.auth.hasAnyPermission(['group:add', 'group:edit', 'group:delete'])) {
            this.router.navigate(['/dashboard']);
            return;
        }
        this.canAdd = this.auth.hasPermission('group:add');
        this.canEdit = this.auth.hasPermission('group:edit');
        this.canDelete = this.auth.hasPermission('group:delete');
        this.loadGroups();
    }

    loadGroups(): void {
        this.groups = this.groupService.getGroups();
    }

    // === CREATE ===
    openCreateDialog(): void {
        this.newGroupName = '';
        this.newGroupDesc = '';
        this.showCreateDialog = true;
    }

    createGroup(): void {
        if (!this.newGroupName.trim()) {
            this.msg.add({ severity: 'warn', summary: 'Atención', detail: 'El nombre es obligatorio', life: 3000 });
            return;
        }
        this.groupService.addGroup(this.newGroupName.trim(), this.newGroupDesc.trim());
        this.loadGroups();
        this.showCreateDialog = false;
        this.msg.add({ severity: 'success', summary: 'Creado', detail: `Grupo "${this.newGroupName.trim()}" creado`, life: 2000 });
    }

    // === SELECT / EDIT ===
    selectGroup(group: GroupData): void {
        this.selectedGroup = this.groupService.getGroupById(group.id) ?? null;
        this.editName = this.selectedGroup?.name ?? '';
        this.editDesc = this.selectedGroup?.description ?? '';
        this.showEditDialog = true;
    }

    saveGroup(): void {
        if (!this.selectedGroup) return;
        this.selectedGroup.name = this.editName;
        this.selectedGroup.description = this.editDesc;
        this.groupService.updateGroup(this.selectedGroup);
        this.loadGroups();
        this.showEditDialog = false;
        this.msg.add({ severity: 'success', summary: 'Actualizado', detail: 'Grupo actualizado correctamente', life: 2000 });
    }

    // === DELETE ===
    deleteGroup(group: GroupData): void {
        this.confirm.confirm({
            message: `¿Estás seguro de eliminar el grupo "${group.name}"?`,
            header: 'Confirmar eliminación',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sí, eliminar',
            rejectLabel: 'Cancelar',
            accept: () => {
                this.groupService.deleteGroup(group.id);
                this.loadGroups();
                if (this.selectedGroup?.id === group.id) {
                    this.selectedGroup = null;
                    this.showEditDialog = false;
                }
                this.msg.add({ severity: 'success', summary: 'Eliminado', detail: `Grupo "${group.name}" eliminado`, life: 2000 });
            }
        });
    }

    // === MEMBERS ===
    addMember(): void {
        if (!this.selectedGroup || !this.newMemberEmail.trim()) return;
        const id = this.selectedGroup.members.length + 100;
        this.groupService.addMember(this.selectedGroup.id, {
            id, name: this.newMemberEmail.split('@')[0], email: this.newMemberEmail.trim(), role: 'Member'
        });
        this.selectedGroup = this.groupService.getGroupById(this.selectedGroup.id) ?? null;
        this.newMemberEmail = '';
        this.msg.add({ severity: 'success', summary: 'Agregado', detail: 'Miembro agregado al grupo', life: 2000 });
    }

    removeMember(memberId: number, memberName: string): void {
        if (!this.selectedGroup) return;
        this.confirm.confirm({
            message: `¿Eliminar a ${memberName} del grupo?`,
            header: 'Confirmar',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sí', rejectLabel: 'No',
            accept: () => {
                this.groupService.removeMember(this.selectedGroup!.id, memberId);
                this.selectedGroup = this.groupService.getGroupById(this.selectedGroup!.id) ?? null;
                this.msg.add({ severity: 'success', summary: 'Eliminado', detail: `${memberName} eliminado del grupo`, life: 2000 });
            }
        });
    }
}
