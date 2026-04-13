import { Routes } from '@angular/router';
import { LandingComponent } from './landing/landing.component';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { HomeComponent } from './home/home.component';
import { GroupSelectComponent } from './group-select/group-select.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { KanbanComponent } from './kanban/kanban.component';
import { TicketListComponent } from './ticket-list/ticket-list.component';
import { TicketDetailComponent } from './ticket-detail/ticket-detail.component';
import { TicketCreateComponent } from './ticket-create/ticket-create.component';
import { UserComponent } from './user/user.component';
import { GroupManagementComponent } from './group-management/group-management.component';
import { UserManagementComponent } from './user-management/user-management.component';
import { GroupViewComponent } from './group-view/group-view.component';
import { authGuard, permissionGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'groups', component: GroupSelectComponent },
      { path: 'group/:id', component: GroupViewComponent },
      { path: 'kanban', component: KanbanComponent },
      { path: 'tickets', component: TicketListComponent },
      { path: 'ticket-create', component: TicketCreateComponent },
      { path: 'ticket/:id', component: TicketDetailComponent },
      { path: 'profile', component: UserComponent },
      { path: 'group-manage', component: GroupManagementComponent, canActivate: [permissionGuard('group:add', 'group:edit', 'group:delete', 'groups:manage')] },
      { path: 'user-manage', component: UserManagementComponent, canActivate: [permissionGuard('user:create', 'user:edit', 'user:delete', 'users:manage')] },
    ]
  }
];
