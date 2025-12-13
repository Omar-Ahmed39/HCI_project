import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FinanceService } from '../../core/services/finance.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="flex items-center justify-center min-h-[80vh]">
      <div class="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-100">
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 mb-4">
            <i class="fas fa-wallet text-3xl"></i>
          </div>
          <h2 class="text-3xl font-bold text-gray-800">Welcome Back</h2>
          <p class="text-gray-500 mt-2">Sign in to access your data</p>
        </div>

        <div *ngIf="authError" class="bg-red-100 text-red-700 p-3 rounded mb-4">{{ authError }}</div>

        <form [formGroup]="loginForm" (ngSubmit)="performLogin()" class="space-y-6">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input type="email" formControlName="email" class="block w-full border-gray-300 rounded-lg border focus:ring-indigo-500 focus:border-indigo-500 p-2.5">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input type="password" formControlName="password" class="block w-full border-gray-300 rounded-lg border focus:ring-indigo-500 focus:border-indigo-500 p-2.5">
          </div>

          <button type="submit" [disabled]="loginForm.invalid || isLoading" class="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition">
            <span *ngIf="!isLoading">Sign In</span>
            <span *ngIf="isLoading"><i class="fas fa-circle-notch fa-spin"></i> Processing...</span>
          </button>
          
          <div class="text-center text-sm text-gray-500">
            <p>Don't have an account? <a routerLink="/register" class="text-indigo-600 font-medium cursor-pointer hover:underline">Register now</a></p>
          </div>
        </form>
      </div>
    </div>
  `
})
export class LoginComponent {
  fb = inject(FormBuilder);
  financeService = inject(FinanceService);
  router = inject(Router);

  isLoading = false;
  authError = '';

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  async performLogin() {
    if (this.loginForm.invalid) return;
    this.isLoading = true;
    this.authError = '';
    try {
      const { email, password } = this.loginForm.value;
      await this.financeService.loginUser(email, password);
      this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.authError = err.message || 'Login failed';
    } finally {
      this.isLoading = false;
    }
  }
}