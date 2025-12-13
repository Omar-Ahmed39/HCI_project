import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FinanceService } from '../../core/services/finance.service';
import { SavingsGoal } from '../../core/models/finance.models';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-goals',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    template: `
    <div class="space-y-6 animate-fade-in">
      <h2 class="text-2xl font-bold text-gray-800">Savings Goals</h2>
      
      <div class="bg-white p-6 rounded-xl shadow-sm">
          <form [formGroup]="goalForm" (ngSubmit)="addGoal()" class="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Title</label>
                  <input type="text" formControlName="title" placeholder="Vacation" class="w-full border p-2 rounded-md">
              </div>
              <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Target</label>
                  <input type="number" formControlName="targetAmount" placeholder="1000" class="w-full border p-2 rounded-md">
              </div>
              <button type="submit" [disabled]="goalForm.invalid" class="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">Create</button>
          </form>
      </div>

       <div class="grid grid-cols-1 gap-4">
           <div *ngFor="let g of goals()" class="bg-white p-6 rounded-xl shadow-sm flex flex-col md:flex-row gap-6 items-center border border-gray-100">
               <div class="grow w-full">
                   <div class="flex justify-between mb-2">
                       <h3 class="font-bold text-lg">{{g.title}}</h3>
                       <span class="text-sm text-gray-600">{{ g.currentAmount | currency }} of {{ g.targetAmount | currency }}</span>
                   </div>
                   
                   <div class="w-full bg-gray-100 rounded-full h-3">
                       <div class="h-3 rounded-full transition-all duration-1000" 
                            [ngClass]="g.currentAmount >= g.targetAmount ? 'bg-green-600' : 'bg-green-500'"
                            [style.width.%]="(g.currentAmount / g.targetAmount) * 100">
                       </div>
                   </div>
                   
                   <p *ngIf="g.currentAmount >= g.targetAmount" class="text-xs text-green-600 font-bold mt-1">
                       <i class="fas fa-check-circle"></i> Goal Completed!
                   </p>
               </div>

               <div class="flex gap-2 w-full md:w-auto" *ngIf="g.currentAmount < g.targetAmount">
                   <input type="number" #addAmount placeholder="Add $" class="border rounded px-2 py-1 w-24 text-sm">
                   <button (click)="addToGoal(g, addAmount.value); addAmount.value=''" class="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700">Deposit</button>
                   <button (click)="deleteGoal(g.id!)" class="text-gray-300 hover:text-red-500 px-2"><i class="fas fa-trash"></i></button>
               </div>
               
               <div class="flex gap-2 w-full md:w-auto" *ngIf="g.currentAmount >= g.targetAmount">
                   <button (click)="deleteGoal(g.id!)" class="text-red-500 hover:text-red-700 px-3 py-1 border border-red-200 rounded text-sm">Remove Goal</button>
               </div>
           </div>
       </div>
    </div>
  `
})
export class GoalsComponent implements OnInit, OnDestroy {
    financeService = inject(FinanceService);
    fb = inject(FormBuilder);
    goals = signal<SavingsGoal[]>([]);
    sub!: Subscription;

    goalForm = this.fb.group({
        title: ['', Validators.required],
        targetAmount: [null, [Validators.required, Validators.min(1)]],
        currentAmount: [0]
    });

    ngOnInit() {
        this.sub = this.financeService.goals$.subscribe(data => this.goals.set(data));
    }

    ngOnDestroy() { if (this.sub) this.sub.unsubscribe(); }

    addGoal() {
        if (this.goalForm.valid) {
            this.financeService.addGoal({ ...this.goalForm.value as any, currentAmount: 0 });
            this.goalForm.reset();
        }
    }

    deleteGoal(id: string) { this.financeService.deleteGoal(id); }

    addToGoal(goal: SavingsGoal, amountStr: string) {
        const amount = parseFloat(amountStr);

        if (isNaN(amount) || amount <= 0) return;

        const remaining = goal.targetAmount - goal.currentAmount;

        if (amount > remaining) {
            alert(`Error: You only need ${remaining} to reach your goal! You cannot deposit ${amount}.`);
            return; 
        }

        this.financeService.updateGoalAmount(goal.id!, goal.currentAmount + amount);

        this.financeService.addTransaction({
            title: `Savings: ${goal.title}`,
            amount: amount,
            type: 'expense',
            category: 'Savings',
            isRecurring: false
        });
    }
}