import { Component, inject, computed, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FinanceService } from '../../core/services/finance.service';
import { Transaction, SavingsGoal } from '../../core/models/finance.models';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6 animate-fade-in">
      <h2 class="text-2xl font-bold text-gray-800">Financial Overview</h2>
      
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="bg-white p-6 rounded-xl shadow-sm border-l-4 border-green-500">
          <p class="text-sm text-gray-500 uppercase">Total Income</p>
          <p class="text-2xl font-bold text-green-600 mt-2">{{ totalIncome() | currency }}</p>
        </div>
        <div class="bg-white p-6 rounded-xl shadow-sm border-l-4 border-red-500">
          <p class="text-sm text-gray-500 uppercase">Total Expenses</p>
          <p class="text-2xl font-bold text-red-600 mt-2">{{ totalExpenses() | currency }}</p>
        </div>
        <div class="bg-white p-6 rounded-xl shadow-sm border-l-4" [ngClass]="balance() >= 0 ? 'border-blue-500' : 'border-yellow-500'">
          <p class="text-sm text-gray-500 uppercase">Net Balance</p>
          <p class="text-2xl font-bold mt-2" [ngClass]="balance() >= 0 ? 'text-blue-600' : 'text-yellow-600'">{{ balance() | currency }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          <div class="bg-white p-6 rounded-xl shadow-sm">
              <h3 class="text-lg font-semibold mb-4 text-gray-700">Cash Flow</h3>
              <div class="flex items-end space-x-12 h-48 border-b border-gray-200 pb-2 justify-center">
                    <div class="flex flex-col items-center w-16 h-full justify-end group cursor-pointer">
                      <div class="w-full bg-green-100 rounded-t-md relative transition-all duration-500 group-hover:bg-green-200" 
                           [style.height.%]="getPercentage(totalIncome())">
                           <div class="absolute bottom-0 w-full bg-green-500 rounded-t-md transition-all duration-500" [style.height.px]="4"></div>
                           <div class="absolute -top-8 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition">
                             {{ totalIncome() | currency }}
                           </div>
                      </div>
                      <span class="text-xs mt-2 font-medium text-gray-600">Income</span>
                    </div>

                    <div class="flex flex-col items-center w-16 h-full justify-end group cursor-pointer">
                      <div class="w-full bg-red-100 rounded-t-md relative transition-all duration-500 group-hover:bg-red-200" 
                           [style.height.%]="getPercentage(totalExpenses())">
                           <div class="absolute bottom-0 w-full bg-red-500 rounded-t-md transition-all duration-500" [style.height.px]="4"></div>
                           <div class="absolute -top-8 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition">
                             {{ totalExpenses() | currency }}
                           </div>
                      </div>
                      <span class="text-xs mt-2 font-medium text-gray-600">Expense</span>
                    </div>
              </div>
          </div>

          <div class="bg-white p-6 rounded-xl shadow-sm overflow-y-auto max-h-[300px]">
              <h3 class="text-lg font-semibold mb-4 text-gray-700">Savings Goals Status</h3>
              
              <div *ngIf="goals().length === 0" class="text-center text-gray-400 py-8">
                  <p>No goals set yet.</p>
              </div>

              <div *ngFor="let g of goals()" class="mb-4 last:mb-0">
                  <div class="flex justify-between text-sm mb-1">
                      <span class="font-medium text-gray-700">{{ g.title }}</span>
                      <span class="text-gray-500">{{ g.currentAmount | currency }} / {{ g.targetAmount | currency }}</span>
                  </div>
                  <div class="w-full bg-gray-100 rounded-full h-2.5">
                      <div class="bg-indigo-600 h-2.5 rounded-full transition-all duration-1000" 
                           [style.width.%]="(g.currentAmount / g.targetAmount) * 100">
                      </div>
                  </div>
              </div>
          </div>

      </div>
    </div>
  `
})
export class DashboardComponent implements OnInit, OnDestroy {
  financeService = inject(FinanceService);

  transactions = signal<Transaction[]>([]);
  goals = signal<SavingsGoal[]>([]); 

  subs: Subscription[] = [];

  totalIncome = computed(() => this.transactions().filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0));
  totalExpenses = computed(() => this.transactions().filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0));
  balance = computed(() => this.totalIncome() - this.totalExpenses());

  ngOnInit() {
    this.subs.push(
      this.financeService.transactions$.subscribe(data => this.transactions.set(data)),
      this.financeService.goals$.subscribe(data => this.goals.set(data)) 
    );
  }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe());
  }

  getPercentage(val: number): number {
    const max = Math.max(this.totalIncome(), this.totalExpenses()) || 1;
    return Math.min((val / max) * 100, 100);
  }
}