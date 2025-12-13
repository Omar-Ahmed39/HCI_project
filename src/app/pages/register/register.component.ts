import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FinanceService } from '../../core/services/finance.service';

export function strongPasswordValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value || '';

    if (!value) return null;

    const hasUpper = /[A-Z]/.test(value);
    const hasNumeric = /[0-9]/.test(value);
    const hasSymbol = /[@$!%*?&#\-_]/.test(value);
    const validLength = value.length >= 8;

    const passwordValid = hasUpper && hasNumeric && hasSymbol && validLength;

    return !passwordValid ? {
      strongPassword: {
        hasUpper: hasUpper,
        hasNumeric: hasNumeric,
        hasSymbol: hasSymbol,
        validLength: validLength
      }
    } : null;
  }
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="flex items-center justify-center min-h-[80vh]">
      <div class="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-100">
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 text-green-600 mb-4">
            <i class="fas fa-user-plus text-3xl"></i>
          </div>
          <h2 class="text-3xl font-bold text-gray-800">Create Account</h2>
        </div>

        <div *ngIf="authError" class="bg-red-100 text-red-700 p-3 rounded mb-4">{{ authError }}</div>

        <form [formGroup]="registerForm" (ngSubmit)="performRegister()" class="space-y-6">
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input type="email" formControlName="email" class="block w-full border-gray-300 rounded-lg border focus:ring-green-500 focus:border-green-500 p-2.5">
            
            <div *ngIf="registerForm.get('email')?.invalid && (registerForm.get('email')?.dirty || registerForm.get('email')?.touched)" class="text-red-500 text-xs mt-1">
              <div *ngIf="registerForm.get('email')?.hasError('required')">Email is required.</div>
              <div *ngIf="registerForm.get('email')?.hasError('email')">Please enter a valid email address.</div>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input type="password" formControlName="password" class="block w-full border-gray-300 rounded-lg border focus:ring-green-500 focus:border-green-500 p-2.5">
            
            <div *ngIf="passwordControl?.dirty || passwordControl?.touched" class="mt-3 bg-gray-50 p-3 rounded-md border border-gray-200 transition-all duration-300">
                <p class="text-xs font-semibold text-gray-500 mb-2">Password must contain:</p>
                <ul class="text-xs space-y-1">
                    
                    <li class="flex items-center gap-2" 
                        [ngClass]="passwordControl?.errors?.['strongPassword']?.validLength || !passwordControl?.errors?.['strongPassword'] ? 'text-green-600 font-medium' : 'text-gray-500'">
                        <i class="fas" [ngClass]="passwordControl?.errors?.['strongPassword']?.validLength || !passwordControl?.errors?.['strongPassword'] ? 'fa-check-circle' : 'fa-circle'"></i>
                        At least 8 characters
                    </li>

                    <li class="flex items-center gap-2" 
                        [ngClass]="passwordControl?.errors?.['strongPassword']?.hasUpper || !passwordControl?.errors?.['strongPassword'] ? 'text-green-600 font-medium' : 'text-gray-500'">
                        <i class="fas" [ngClass]="passwordControl?.errors?.['strongPassword']?.hasUpper || !passwordControl?.errors?.['strongPassword'] ? 'fa-check-circle' : 'fa-circle'"></i>
                        One uppercase letter (A-Z)
                    </li>

                    <li class="flex items-center gap-2" 
                        [ngClass]="passwordControl?.errors?.['strongPassword']?.hasNumeric || !passwordControl?.errors?.['strongPassword'] ? 'text-green-600 font-medium' : 'text-gray-500'">
                        <i class="fas" [ngClass]="passwordControl?.errors?.['strongPassword']?.hasNumeric || !passwordControl?.errors?.['strongPassword'] ? 'fa-check-circle' : 'fa-circle'"></i>
                        One number (0-9)
                    </li>

                    <li class="flex items-center gap-2" 
                        [ngClass]="passwordControl?.errors?.['strongPassword']?.hasSymbol || !passwordControl?.errors?.['strongPassword'] ? 'text-green-600 font-medium' : 'text-gray-500'">
                        <i class="fas" [ngClass]="passwordControl?.errors?.['strongPassword']?.hasSymbol || !passwordControl?.errors?.['strongPassword'] ? 'fa-check-circle' : 'fa-circle'"></i>
                        One symbol (@ $ ! % * ? & # - _)
                    </li>
                </ul>
            </div>
          </div>

          <button type="submit" [disabled]="registerForm.invalid || isLoading" class="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 transition">
             <span *ngIf="!isLoading">Register</span>
             <span *ngIf="isLoading"><i class="fas fa-circle-notch fa-spin"></i> Creating Account...</span>
          </button>
          
          <div class="text-center text-sm text-gray-500">
            <p>Already have an account? <a routerLink="/login" class="text-indigo-600 font-medium cursor-pointer hover:underline">Sign in</a></p>
          </div>
        </form>
      </div>
    </div>
  `
})
export class RegisterComponent {
  fb = inject(FormBuilder);
  financeService = inject(FinanceService);
  router = inject(Router);

  isLoading = false;
  authError = '';

  registerForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, strongPasswordValidator()]]
  });

  get passwordControl() {
    return this.registerForm.get('password');
  }

  async performRegister() {
    if (this.registerForm.invalid) return;
    this.isLoading = true;
    try {
      const { email, password } = this.registerForm.value;
      await this.financeService.registerUser(email, password);
      this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.authError = err.message || 'Registration failed';
    } finally {
      this.isLoading = false;
    }
  }
}