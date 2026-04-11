import { Injectable } from '@angular/core';

export interface GroupData {
    id: number;
    name: string;
    description: string;
    icon: string;
    members: { id: number; name: string; email: string; role: string }[];
}

@Injectable({ providedIn: 'root' })
export class GroupService {
    private groups: GroupData[] = [
        {
            id: 1, name: 'Equipo Dev', description: 'Equipo principal de desarrollo de software', icon: 'pi pi-code',
            members: [
                { id: 1, name: 'Carlos Méndez', email: 'admin@erp.com', role: 'Lead' },
                { id: 2, name: 'Ana López', email: 'user@erp.com', role: 'Developer' }
            ]
        },
        {
            id: 2, name: 'Soporte', description: 'Equipo de soporte técnico y atención al cliente', icon: 'pi pi-headphones',
            members: [
                { id: 1, name: 'Carlos Méndez', email: 'admin@erp.com', role: 'Manager' },
                { id: 2, name: 'Ana López', email: 'user@erp.com', role: 'Agent' }
            ]
        },
        {
            id: 3, name: 'UX Design', description: 'Equipo de diseño de experiencia de usuario', icon: 'pi pi-palette',
            members: [
                { id: 1, name: 'Carlos Méndez', email: 'admin@erp.com', role: 'Reviewer' }
            ]
        }
    ];

    getGroups(): GroupData[] { return this.groups.map(g => ({ ...g, members: [...g.members] })); }
    getGroupById(id: number): GroupData | undefined { const g = this.groups.find(g => g.id === id); return g ? { ...g, members: [...g.members] } : undefined; }
    getUserGroups(userId: number): GroupData[] { return this.groups.filter(g => g.members.some(m => m.id === userId)).map(g => ({ ...g, members: [...g.members] })); }
    getTotalGroups(): number { return this.groups.length; }

    addGroup(name: string, description: string): GroupData {
        const newId = Math.max(...this.groups.map(g => g.id), 0) + 1;
        const icons = ['pi pi-folder', 'pi pi-briefcase', 'pi pi-star', 'pi pi-bolt', 'pi pi-flag'];
        const newGroup: GroupData = {
            id: newId,
            name,
            description,
            icon: icons[newId % icons.length],
            members: []
        };
        this.groups = [...this.groups, newGroup];
        console.log(`%c📁 Grupo creado: ${name}`, 'color: #4CAF50; font-weight: bold;');
        return newGroup;
    }

    deleteGroup(groupId: number): void {
        this.groups = this.groups.filter(g => g.id !== groupId);
        console.log(`%c🗑️ Grupo eliminado: #${groupId}`, 'color: #f44336; font-weight: bold;');
    }

    updateGroup(group: GroupData): void {
        const idx = this.groups.findIndex(g => g.id === group.id);
        if (idx >= 0) this.groups[idx] = { ...group, members: [...group.members] };
    }

    addMember(groupId: number, member: { id: number; name: string; email: string; role: string }): void {
        const g = this.groups.find(g => g.id === groupId);
        if (g) g.members = [...g.members, member];
    }

    removeMember(groupId: number, memberId: number): void {
        const g = this.groups.find(g => g.id === groupId);
        if (g) g.members = g.members.filter(m => m.id !== memberId);
    }
}
