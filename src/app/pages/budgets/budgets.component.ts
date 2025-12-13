import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FinanceService } from '../../core/services/finance.service';
import { Budget, Transaction } from '../../core/models/finance.models';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-budgets',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    template: `
    <div class="space-y-6 animate-fade-in">
      <h2 class="text-2xl font-bold text-gray-800">Monthly Budgets</h2>
      <div class="bg-white p-6 rounded-xl shadow-sm">
          <form [formGroup]="budgetForm" (ngSubmit)="addBudget()" class="flex gap-4 items-end">
              <div class="grow">
                  <label class="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select formControlName="category" class="w-full border p-2 rounded-md">
                       <option *ngFor="let c of categories" [value]="c">{{c}}</option>
                  </select>
              </div>
              <div class="w-1/3">
                  <label class="block text-sm font-medium text-gray-700 mb-1">Limit</label>
                  <input type="number" formControlName="limit" class="w-full border p-2 rounded-md">
              </div>
              <button type="submit" [disabled]="budgetForm.invalid" class="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700">Set</button>
          </form>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div *ngFor="let b of budgets()" class="bg-white overflow-hidden p-6 rounded-xl shadow-sm relative border border-gray-100">
              <button (click)="deleteBudget(b.id!)" class="absolute top-4 right-4 text-gray-300 hover:text-red-500"><i class="fas fa-times"></i></button>
              <div class="flex justify-between  items-baseline mb-3">
                  <h3 class="text-lg font-bold">{{b.category}}</h3>
                  <span class="text-sm text-gray-500">{{ getSpentByCategory(b.category) | currency }} / {{ b.limit | currency }}</span>
              </div>
              <div class="w-full bg-gray-100 rounded-full h-2.5">
                  <div class="h-2.5 rounded-full transition-all duration-1000"
                       [ngClass]="getBudgetColor(getSpentByCategory(b.category), b.limit)"
                       [style.width.%]="(getSpentByCategory(b.category) / b.limit) * 100">
                  </div>
              </div>
          </div>
      </div>
    </div>
  `
})
export class BudgetsComponent implements OnInit, OnDestroy {
    financeService = inject(FinanceService);
    fb = inject(FormBuilder);
    budgets = signal<Budget[]>([]);
    transactions = signal<Transaction[]>([]);
    subs: Subscription[] = [];
    categories = ['Housing', 'Food', 'Transportation', 'Utilities', 'Entertainment', 'Health', 'Other'];

    budgetForm = this.fb.group({
        category: ['Food', Validators.required],
        limit: [null, [Validators.required, Validators.min(1)]]
    });

    ngOnInit() {
        this.subs.push(
            this.financeService.budgets$.subscribe(data => this.budgets.set(data)),
            this.financeService.transactions$.subscribe(data => this.transactions.set(data))
        );
    }

    ngOnDestroy() { this.subs.forEach(s => s.unsubscribe()); }

    addBudget() {
        if (this.budgetForm.valid) {
            this.financeService.addBudget(this.budgetForm.value as any);
            this.budgetForm.reset({ category: 'Food' });
        }
    }

    deleteBudget(id: string) { this.financeService.deleteBudget(id); }

    getSpentByCategory(category: string): number {
        return this.transactions()
            .filter(t => t.type === 'expense' && t.category === category)
            .reduce((acc, t) => acc + t.amount, 0);
    }

    getBudgetColor(spent: number, limit: number): string {
        const ratio = spent / limit;
        if (ratio > 1) return 'bg-red-500';
        if (ratio > 0.8) return 'bg-yellow-500';
        return 'bg-blue-500';
    }
}