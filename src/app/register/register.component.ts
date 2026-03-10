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

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private messageService: MessageService
  ) {
    // Max date = 18 years ago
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

    console.log('%c📝 Register Page cargada', 'color: #4CAF50; font-weight: bold; font-size: 14px;');
  }

  noWhitespace(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null;
    return value.trim().length === 0 ? { whitespace: true } : null;
  }

  onlyLetters(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null;
    // Allows letters (including accented), spaces, hyphens, and apostrophes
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

  onRegister(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.messageService.add({
        severity: 'warn',
        summary: 'Formulario incompleto',
        detail: 'Revisa los campos marcados en rojo',
        life: 4000
      });
      console.log('%c⚠️ Formulario de registro inválido', 'color: #FF9800; font-weight: bold;');
      console.table(this.registerForm.errors);
      return;
    }

    console.log('%c✅ Registro exitoso', 'color: #4CAF50; font-weight: bold; font-size: 14px;');
    console.log('%cDatos del registro:', 'color: #2E7D32; font-weight: bold;');
    console.table(this.registerForm.value);

    this.messageService.add({
      severity: 'success',
      summary: '¡Registro exitoso!',
      detail: 'Tu cuenta ha sido creada correctamente',
      life: 3000
    });

    setTimeout(() => this.router.navigate(['/login']), 2000);
  }
}
