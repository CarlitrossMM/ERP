import { Component, OnInit } from '@angular/core';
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
import { AuthService } from '../services/auth.service';
import { GroupService, GroupData } from '../services/group.service';

@Component({
    selector: 'app-group-management',
    standalone: true,
    imports: [CommonModule, FormsModule, Card, Button, InputText, TableModule, Dialog, ConfirmDialog],
    providers: [ConfirmationService],
    templateUrl: './group-management.component.html',
    styleUrl: './group-management.component.css'
})
export class GroupManagementComponent implements OnInit {
    group!: GroupData;
    editName = '';
    displayEditDialog = false;
    newMemberEmail = '';

    constructor(private auth: AuthService, private groupService: GroupService, private router: Router, private msg: MessageService, private confirm: ConfirmationService) { }

    ngOnInit(): void {
        if (!this.auth.hasAnyPermission(['group:add', 'group:edit', 'group:delete'])) { this.router.navigate(['/dashboard']); return; }
        const gid = this.auth.groupId;
        if (!gid) { this.router.navigate(['/groups']); return; }
        this.group = this.groupService.getGroupById(gid) ?? { id: 0, name: '', description: '', icon: '', members: [] };
        this.editName = this.group.name;
    }

    saveGroupName(): void {
        this.group.name = this.editName;
        this.groupService.updateGroup(this.group);
        this.displayEditDialog = false;
        this.msg.add({ severity: 'success', summary: 'Actualizado', detail: 'Nombre del grupo actualizado', life: 2000 });
    }

    addMember(): void {
        if (!this.newMemberEmail.trim()) return;
        const id = this.group.members.length + 10;
        this.groupService.addMember(this.group.id, { id, name: this.newMemberEmail.split('@')[0], email: this.newMemberEmail, role: 'Member' });
        this.group = this.groupService.getGroupById(this.group.id)!;
        this.newMemberEmail = '';
        this.msg.add({ severity: 'success', summary: 'Agregado', detail: 'Miembro agregado al grupo', life: 2000 });
    }

    removeMember(memberId: number, memberName: string): void {
        this.confirm.confirm({
            message: `¿Eliminar a ${memberName} del grupo?`,
            header: 'Confirmar',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sí', rejectLabel: 'No',
            accept: () => {
                this.groupService.removeMember(this.group.id, memberId);
                this.group = this.groupService.getGroupById(this.group.id)!;
                this.msg.add({ severity: 'success', summary: 'Eliminado', detail: `${memberName} eliminado del grupo`, life: 2000 });
            }
        });
    }
}
