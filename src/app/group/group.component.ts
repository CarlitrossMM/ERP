import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { InputNumber } from 'primeng/inputnumber';
import { Textarea } from 'primeng/textarea';
import { TableModule } from 'primeng/table';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Tag } from 'primeng/tag';

export interface Group {
    id: number;
    nivel: string;
    autor: string;
    nombre: string;
    integrantes: number;
    tickets: number;
    descripcion: string;
}

@Component({
    selector: 'app-group',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        Card,
        Button,
        Dialog,
        InputText,
        InputNumber,
        Textarea,
        TableModule,
        ConfirmDialog,
        Tag
    ],
    providers: [ConfirmationService],
    templateUrl: './group.component.html',
    styleUrl: './group.component.css'
})
export class GroupComponent {
    groups: Group[] = [
        { id: 1, nivel: 'Alto', autor: 'Carlos Méndez', nombre: 'Grupo Alpha', integrantes: 8, tickets: 12, descripcion: 'Equipo principal de desarrollo frontend.' },
        { id: 2, nivel: 'Medio', autor: 'Ana López', nombre: 'Grupo Beta', integrantes: 5, tickets: 7, descripcion: 'Equipo de diseño UX/UI.' },
        { id: 3, nivel: 'Bajo', autor: 'Luis Torres', nombre: 'Grupo Gamma', integrantes: 3, tickets: 4, descripcion: 'Equipo de soporte técnico.' },
        { id: 4, nivel: 'Alto', autor: 'María García', nombre: 'Grupo Delta', integrantes: 10, tickets: 18, descripcion: 'Equipo de backend y APIs.' },
        { id: 5, nivel: 'Medio', autor: 'Pedro Ramírez', nombre: 'Grupo Epsilon', integrantes: 6, tickets: 9, descripcion: 'Equipo de QA y testing.' },
    ];

    displayDialog = false;
    dialogTitle = '';
    isEditing = false;
    editIndex = -1;

    currentGroup: Group = this.emptyGroup();

    constructor(
        private messageService: MessageService,
        private confirmationService: ConfirmationService
    ) {
        console.log('%c👥 Group Page cargada', 'color: #4CAF50; font-weight: bold; font-size: 14px;');
    }

    emptyGroup(): Group {
        return { id: 0, nivel: '', autor: '', nombre: '', integrantes: 0, tickets: 0, descripcion: '' };
    }

    openNew(): void {
        this.currentGroup = this.emptyGroup();
        this.dialogTitle = 'Nuevo Grupo';
        this.isEditing = false;
        this.displayDialog = true;
        console.log('%c➕ Abriendo formulario de nuevo grupo', 'color: #2196F3; font-weight: bold;');
    }

    editGroup(group: Group, index: number): void {
        this.currentGroup = { ...group };
        this.editIndex = index;
        this.dialogTitle = 'Editar Grupo';
        this.isEditing = true;
        this.displayDialog = true;
        console.log(`%c✏️ Editando grupo: ${group.nombre}`, 'color: #FF9800; font-weight: bold;');
    }

    saveGroup(): void {
        if (!this.currentGroup.nombre || !this.currentGroup.autor || !this.currentGroup.nivel) {
            this.messageService.add({ severity: 'warn', summary: 'Atención', detail: 'Completa los campos requeridos', life: 3000 });
            return;
        }

        if (this.isEditing) {
            this.groups[this.editIndex] = { ...this.currentGroup };
            this.messageService.add({ severity: 'success', summary: '¡Actualizado!', detail: `Grupo "${this.currentGroup.nombre}" actualizado`, life: 3000 });
            console.log('%c✅ Grupo actualizado', 'color: #4CAF50; font-weight: bold;');
        } else {
            this.currentGroup.id = this.groups.length + 1;
            this.groups = [...this.groups, { ...this.currentGroup }];
            this.messageService.add({ severity: 'success', summary: '¡Creado!', detail: `Grupo "${this.currentGroup.nombre}" creado`, life: 3000 });
            console.log('%c✅ Grupo creado', 'color: #4CAF50; font-weight: bold;');
        }

        console.table(this.currentGroup);
        this.displayDialog = false;
    }

    deleteGroup(group: Group, index: number): void {
        this.confirmationService.confirm({
            message: `¿Estás seguro de eliminar el grupo "${group.nombre}"?`,
            header: 'Confirmar Eliminación',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Sí, eliminar',
            rejectLabel: 'Cancelar',
            accept: () => {
                this.groups = this.groups.filter((_, i) => i !== index);
                this.messageService.add({ severity: 'success', summary: '¡Eliminado!', detail: `Grupo "${group.nombre}" eliminado`, life: 3000 });
                console.log(`%c🗑️ Grupo eliminado: ${group.nombre}`, 'color: #f44336; font-weight: bold;');
            }
        });
    }

    getNivelSeverity(nivel: string): "success" | "info" | "warn" | "danger" | "secondary" | "contrast" | undefined {
        switch (nivel) {
            case 'Alto': return 'danger';
            case 'Medio': return 'warn';
            case 'Bajo': return 'info';
            default: return 'secondary';
        }
    }
}
