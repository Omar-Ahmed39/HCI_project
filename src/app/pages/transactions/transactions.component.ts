import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FinanceService } from '../../core/services/finance.service';
import { Transaction } from '../../core/models/finance.models';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-transactions',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    template: `
    <div class="space-y-6 animate-fade-in">
      <h2 class="text-2xl font-bold text-gray-800">Manage Transactions</h2>

      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          
          <div *ngIf="errorMessage" class="mb-4 p-3 bg-red-100 text-red-700 rounded-md border border-red-200 flex justify-between items-center">
              <span><i class="fas fa-exclamation-circle mr-2"></i> {{ errorMessage }}</span>
              <button (click)="errorMessage = ''" class="text-red-500 hover:text-red-700"><i class="fas fa-times"></i></button>
          </div>

          <form [formGroup]="transactionForm" (ngSubmit)="saveTransaction()" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
              
              <div class="lg:col-span-2">
                  <label class="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select formControlName="type" class="w-full border p-2 rounded-md">
                      <option value="expense">Expense</option>
                      <option value="income">Income</option>
                  </select>
              </div>

              <div class="lg:col-span-3">
                  <label class="block text-sm font-medium text-gray-700 mb-1">Title</label>
                  <input type="text" formControlName="title" placeholder="Grocery" class="w-full border p-2 rounded-md">
              </div>

              <div class="lg:col-span-2">
                  <label class="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                  <input type="number" formControlName="amount" placeholder="0.00" class="w-full border p-2 rounded-md">
              </div>

              <div class="lg:col-span-3">
                    <label class="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <select formControlName="category" class="w-full border p-2 rounded-md">
                        <option *ngFor="let c of categories" [value]="c">{{c}}</option>
                    </select>
              </div>

              <div class="lg:col-span-2 flex items-center justify-center pb-3">
                <label class="inline-flex items-center cursor-pointer">
                  <input type="checkbox" formControlName="isRecurring" class="form-checkbox h-5 w-5 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500">
                  <span class="ml-2 text-sm text-gray-700">Recurring?</span>
                </label>
              </div>
              
              <div class="lg:col-span-12 flex gap-2 mt-2">
                  <button type="submit" [disabled]="transactionForm.invalid" 
                      [ngClass]="editingId ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-indigo-600 hover:bg-indigo-700'"
                      class="grow text-white px-4 py-2 rounded-md transition font-medium">
                      {{ editingId ? 'Update Transaction' : 'Add Transaction' }}
                  </button>
                  
                  <button *ngIf="editingId" type="button" (click)="cancelEdit()" class="bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 transition">
                      Cancel
                  </button>
              </div>
          </form>
      </div>
      
      <div class="bg-white p-6 rounded-xl shadow-sm">
          <div *ngFor="let t of transactions()" class="flex justify-between items-center p-4 hover:bg-gray-50 border-b last:border-0 transition"
               [ngClass]="{'bg-yellow-50': t.id === editingId}">
              
              <div class="flex items-center gap-4">
                  <div class="w-10 h-10 rounded-full flex items-center justify-center" [ngClass]="t.type === 'income' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'">
                       <i [class]="getIcon(t.category)"></i>
                  </div>
                  <div>
                      <div class="flex items-center gap-2">
                          <p class="font-bold">{{t.title}}</p>
                          <span *ngIf="t.isRecurring" class="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full" title="Recurring Payment">
                              <i class="fas fa-sync-alt"></i> Recurring
                          </span>
                      </div>
                      <p class="text-xs text-gray-500">{{ t.date?.seconds * 1000 | date:'mediumDate' }} • {{t.category}}</p>
                  </div>
              </div>
              <div class="flex items-center gap-4">
                  <span class="font-bold" [ngClass]="t.type === 'income' ? 'text-green-600' : 'text-red-600'">
                      {{ t.type === 'income' ? '+' : '-' }}{{ t.amount | currency }}
                  </span>
                  
                  <button (click)="onEdit(t)" class="text-gray-300 hover:text-blue-500 transition" title="Edit">
                      <i class="fas fa-edit"></i>
                  </button>

                  <button (click)="deleteTransaction(t.id!)" class="text-gray-300 hover:text-red-500 transition" title="Delete">
                      <i class="fas fa-trash"></i>
                  </button>
              </div>
          </div>
          
          <div *ngIf="transactions().length === 0" class="text-center py-8 text-gray-400">
              No transactions yet. Start adding!
          </div>
      </div>
    </div>
  `
})
export class TransactionsComponent implements OnInit, OnDestroy {
    financeService = inject(FinanceService);
    fb = inject(FormBuilder);
    transactions = signal<Transaction[]>([]);
    sub!: Subscription;
    categories = ['Housing', 'Food', 'Transportation', 'Utilities', 'Entertainment', 'Health', 'Salary', 'Investment', 'Other'];

    editingId: string | null = null;
    errorMessage: string = '';

    transactionForm = this.fb.group({
        title: ['', Validators.required],
        amount: [null, [Validators.required, Validators.min(0.01)]],
        type: ['expense', Validators.required],
        category: ['Other', Validators.required],
        isRecurring: [false] 
    });

    ngOnInit() {
        this.sub = this.financeService.transactions$.subscribe(data => this.transactions.set(data));
    }

    ngOnDestroy() { if (this.sub) this.sub.unsubscribe(); }

    saveTransaction() {
        this.errorMessage = ''; 
        if (this.transactionForm.valid) {
            const formValue = this.transactionForm.value as any;
            const title = formValue.title.trim();

            const duplicate = this.transactions().find(t =>
                t.title.toLowerCase() === title.toLowerCase() &&
                t.type === formValue.type &&
                t.id !== this.editingId
            );

            if (duplicate) {
                this.errorMessage = `A ${formValue.type} source with the name "${title}" already exists! Please edit the existing one.`;
                return;
            }

            if (this.editingId) {
                this.financeService.updateTransaction(this.editingId, formValue);
                this.editingId = null;
            } else {
                this.financeService.addTransaction(formValue);
            }

            this.transactionForm.reset({ type: 'expense', category: 'Other', isRecurring: false });
        }
    }

    onEdit(t: Transaction) {
        this.editingId = t.id!;
        this.errorMessage = '';
        this.transactionForm.patchValue({
            title: t.title,
            amount: t.amount as any,
            type: t.type,
            category: t.category,
            isRecurring: t.isRecurring || false
        });
    }

    cancelEdit() {
        this.editingId = null;
        this.errorMessage = '';
        this.transactionForm.reset({ type: 'expense', category: 'Other', isRecurring: false });
    }

    deleteTransaction(id: string) {
        if (confirm('Delete this transaction?')) this.financeService.deleteTransaction(id);
    }

    getIcon(category: string): string {
        const map: any = {
            'Housing': 'fas fa-home', 'Food': 'fas fa-utensils', 'Transportation': 'fas fa-car',
            'Utilities': 'fas fa-bolt', 'Entertainment': 'fas fa-film', 'Health': 'fas fa-heartbeat',
            'Salary': 'fas fa-money-bill-wave', 'Investment': 'fas fa-chart-line', 'Other': 'fas fa-box'
        };
        return map[category] || 'fas fa-circle';
    }
}