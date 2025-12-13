import { Routes, Router } from '@angular/router'; 
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { TransactionsComponent } from './pages/transactions/transactions.component';
import { BudgetsComponent } from './pages/budgets/budgets.component';
import { GoalsComponent } from './pages/goals/goals.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { inject } from '@angular/core';
import { FinanceService } from './core/services/finance.service';
import { map, take } from 'rxjs'; 

const authGuard = () => {
    const service = inject(FinanceService);
    const router = inject(Router);
    return service.userState$.pipe(
        take(1),
        map(user => {
            if (user) return true; 

            router.navigate(['/login']);
            return false;
        })
    );
};


const publicGuard = () => {
    const service = inject(FinanceService);
    const router = inject(Router);
    return service.userState$.pipe(
        take(1),
        map(user => {
            if (user) {
                
                router.navigate(['/dashboard']);
                return false;
            }
            return true; 
        })
    );
};

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'login' 
    },

    { path: 'login', component: LoginComponent, canActivate: [publicGuard] },
    { path: 'register', component: RegisterComponent, canActivate: [publicGuard] },
    { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
    { path: 'transactions', component: TransactionsComponent, canActivate: [authGuard] },
    { path: 'budgets', component: BudgetsComponent, canActivate: [authGuard] },
    { path: 'goals', component: GoalsComponent, canActivate: [authGuard] },
    { path: 'reports', component: ReportsComponent, canActivate: [authGuard] }
];