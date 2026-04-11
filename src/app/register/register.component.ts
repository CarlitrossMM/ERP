import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Card } from 'primeng/card';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { Button } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { DatePicker } from 'primeng/datepicker';
import { AuthService } from '../services/auth.service';


@Component({
  selector: 'app-register',
  host: { ngSkipHydration: 'true' },
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    Card,
    InputText,
    Password,
    Button,
    DatePicker
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  registerForm: FormGroup;
  maxDate: Date;
  loading = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private messageService: MessageService,
    private auth: AuthService
  ) {
    this.maxDate = new Date();
    this.maxDate.setFullYear(this.maxDate.getFullYear() - 18);

    this.registerForm = this.fb.group({
      username: ['', [Validators.required, this.noWhitespace, this.onlyLetters]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(10), this.specialCharValidator]],
      confirmPassword: ['', [Validators.required]],
      fullName: ['', [Validators.required, this.noWhitespace, this.onlyLetters]],
      address: ['', [Validators.required, this.noWhitespace]],
      birthDate: [null, [Validators.required, this.ageValidator]],
      phone: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]]
    }, { validators: this.passwordMatchValidator });
  }

  noWhitespace(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null;
    return value.trim().length === 0 ? { whitespace: true } : null;
  }

  onlyLetters(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null;
    const valid = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'\-]+$/.test(value.trim());
    return valid ? null : { invalidChars: true };
  }

  specialCharValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null;
    const hasSpecial = /[@#$%&*!?]/.test(value);
    return hasSpecial ? null : { specialChar: true };
  }

  ageValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null;
    const birthDate = new Date(value);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 18 ? null : { underage: true };
  }

  passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    if (!password || !confirmPassword) return null;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  async onRegister(): Promise<void> {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.messageService.add({
        severity: 'warn',
        summary: 'Formulario incompleto',
        detail: 'Revisa los campos marcados en rojo',
        life: 4000
      });
      return;
    }

    this.loading = true;
    const v = this.registerForm.value;
    const birthDate = v.birthDate instanceof Date
      ? v.birthDate.toISOString().split('T')[0]
      : (v.birthDate || '');

    try {
      const result = await this.auth.register({
        username: v.username,
        email: v.email,
        password: v.password,
        full_name: v.fullName,
        address: v.address,
        phone: v.phone,
        birth_date: birthDate
      });

      if (result.success) {
        this.messageService.add({
          severity: 'success',
          summary: '¡Registro exitoso!',
          detail: 'Tu cuenta ha sido creada correctamente',
          life: 3000
        });
        setTimeout(() => this.router.navigate(['/login']), 2000);
      } else {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: result.error || 'No se pudo crear la cuenta',
          life: 4000
        });
      }
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Error de conexión', life: 4000 });
    } finally {
      this.loading = false;
    }
  }
}
