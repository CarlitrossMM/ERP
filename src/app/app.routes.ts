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

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'groups', component: GroupSelectComponent },
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      // { path: 'home', component: HomeComponent },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'kanban', component: KanbanComponent },
      { path: 'tickets', component: TicketListComponent },
      { path: 'ticket-create', component: TicketCreateComponent },
      { path: 'ticket/:id', component: TicketDetailComponent },
      { path: 'profile', component: UserComponent },
      { path: 'group-manage', component: GroupManagementComponent },
      { path: 'user-manage', component: UserManagementComponent },
    ]
  }
];
