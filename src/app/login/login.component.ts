import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Card } from 'primeng/card';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { Button } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, Card, InputText, Password, Button],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  username = '';
  password = '';

  constructor(private auth: AuthService, private router: Router, private msg: MessageService) {
    console.log('%c🔐 Login Page cargada', 'color: #4CAF50; font-weight: bold;');
  }

  onLogin(): void {
    if (!this.username || !this.password) {
      this.msg.add({ severity: 'warn', summary: 'Atención', detail: 'Completa todos los campos', life: 3000 });
      return;
    }
    const user = this.auth.login(this.username, this.password);
    if (user) {
      this.msg.add({ severity: 'success', summary: '¡Bienvenido!', detail: `Hola, ${user.fullName}`, life: 2000 });
      if (this.auth.hasPermission('dashboard:view')) {
        setTimeout(() => this.router.navigate(['/dashboard']), 800);
      } else {
        setTimeout(() => this.router.navigate(['/groups']), 800);
      }
    } else {
      this.msg.add({ severity: 'error', summary: 'Error', detail: 'Credenciales incorrectas', life: 4000 });
    }
  }
}
