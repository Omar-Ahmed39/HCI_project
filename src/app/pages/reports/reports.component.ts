import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FinanceService } from '../../core/services/finance.service';
import { Transaction, Budget, SavingsGoal } from '../../core/models/finance.models';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-reports',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="space-y-8 animate-fade-in">
      <h2 class="text-2xl font-bold text-gray-800">Financial Reports</h2>

      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 class="text-lg font-bold text-gray-700 mb-4">Expense Breakdown by Category</h3>
          
          <div *ngIf="expenseCategories().length === 0" class="text-center text-gray-400 py-4">No expenses recorded yet.</div>

          <div class="space-y-4">
              <div *ngFor="let item of expenseCategories()" class="relative">
                  <div class="flex justify-between text-sm font-medium mb-1">
                      <span class="flex items-center gap-2">
                          <i [class]="getIcon(item.category)" class="text-indigo-500"></i> {{ item.category }}
                      </span>
                      <span>{{ item.amount | currency }} ({{ item.percentage | number:'1.0-1' }}%)</span>
                  </div>
                  <div class="w-full bg-gray-100 rounded-full h-2">
                      <div class="bg-indigo-500 h-2 rounded-full" [style.width.%]="item.percentage"></div>
                  </div>
              </div>
          </div>
      </div>

      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <h3 class="text-lg font-bold text-gray-700 mb-4">Budget Variance Analysis</h3>
          
          <div class="overflow-x-auto">
              <table class="min-w-full text-left text-sm">
                  <thead class="bg-gray-50 text-gray-600 uppercase font-medium">
                      <tr>
                          <th class="px-4 py-3">Category</th>
                          <th class="px-4 py-3">Budget Limit</th>
                          <th class="px-4 py-3">Actual Spent</th>
                          <th class="px-4 py-3">Variance</th>
                          <th class="px-4 py-3">Status</th>
                      </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-200">
                      <tr *ngFor="let row of budgetVariance()">
                          <td class="px-4 py-3 font-medium">{{ row.category }}</td>
                          <td class="px-4 py-3">{{ row.limit | currency }}</td>
                          <td class="px-4 py-3">{{ row.spent | currency }}</td>
                          <td class="px-4 py-3 font-bold" [ngClass]="row.variance >= 0 ? 'text-green-600' : 'text-red-600'">
                              {{ row.variance | currency }}
                          </td>
                          <td class="px-4 py-3">
                              <span class="px-2 py-1 rounded-full text-xs font-bold"
                                  [ngClass]="row.variance >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                                  {{ row.variance >= 0 ? 'Under Budget' : 'Over Budget' }}
                              </span>
                          </td>
                      </tr>
                      <tr *ngIf="budgetVariance().length === 0">
                          <td colspan="5" class="px-4 py-4 text-center text-gray-400">No budgets set yet.</td>
                      </tr>
                  </tbody>
              </table>
          </div>
      </div>

      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 class="text-lg font-bold text-gray-700 mb-4">Savings Goals Progress</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div *ngFor="let g of goals()" class="border rounded-lg p-4 bg-gray-50">
                  <h4 class="font-bold text-gray-800">{{ g.title }}</h4>
                  <div class="mt-2 flex justify-between text-xs text-gray-500">
                      <span>{{ g.currentAmount | currency }}</span>
                      <span>Target: {{ g.targetAmount | currency }}</span>
                  </div>
                  <div class="w-full bg-gray-200 rounded-full h-2 mt-2">
                      <div class="h-2 rounded-full transition-all"
                           [ngClass]="g.currentAmount >= g.targetAmount ? 'bg-green-500' : 'bg-blue-500'"
                           [style.width.%]="(g.currentAmount / g.targetAmount) * 100">
                      </div>
                  </div>
                  <p class="text-right text-xs font-bold mt-1" [ngClass]="g.currentAmount >= g.targetAmount ? 'text-green-600' : 'text-blue-600'">
                      {{ (g.currentAmount / g.targetAmount) | percent }}
                  </p>
              </div>
          </div>
      </div>
    </div>
  `
})
export class ReportsComponent implements OnInit, OnDestroy {
    financeService = inject(FinanceService);

    transactions = signal<Transaction[]>([]);
    budgets = signal<Budget[]>([]);
    goals = signal<SavingsGoal[]>([]);
    sub!: Subscription;


    expenseCategories = computed(() => {
        const expenses = this.transactions().filter(t => t.type === 'expense');
        const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0) || 1;


        const grouped = expenses.reduce((acc, curr) => {
            acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
            return acc;
        }, {} as any);

        return Object.keys(grouped).map(cat => ({
            category: cat,
            amount: grouped[cat],
            percentage: (grouped[cat] / totalExpense) * 100
        })).sort((a, b) => b.amount - a.amount); 
    });


    budgetVariance = computed(() => {
        return this.budgets().map(b => {
            const spent = this.transactions()
                .filter(t => t.type === 'expense' && t.category === b.category)
                .reduce((sum, t) => sum + t.amount, 0);
            return {
                category: b.category,
                limit: b.limit,
                spent: spent,
                variance: b.limit - spent
            };
        });
    });

    ngOnInit() {
        this.sub = new Subscription();
        this.sub.add(this.financeService.transactions$.subscribe(d => this.transactions.set(d)));
        this.sub.add(this.financeService.budgets$.subscribe(d => this.budgets.set(d)));
        this.sub.add(this.financeService.goals$.subscribe(d => this.goals.set(d)));
    }

    ngOnDestroy() { if (this.sub) this.sub.unsubscribe(); }

    getIcon(category: string): string {
        const map: any = {
            'Housing': 'fas fa-home', 'Food': 'fas fa-utensils', 'Transportation': 'fas fa-car',
            'Utilities': 'fas fa-bolt', 'Entertainment': 'fas fa-film', 'Health': 'fas fa-heartbeat',
            'Salary': 'fas fa-money-bill-wave', 'Investment': 'fas fa-chart-line', 'Other': 'fas fa-box',
            'Savings': 'fas fa-piggy-bank'
        };
        return map[category] || 'fas fa-circle';
    }
}