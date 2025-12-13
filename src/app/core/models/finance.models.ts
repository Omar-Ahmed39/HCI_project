export interface Transaction {
    id?: string;
    title: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    date: any;
    owner: string;
    isRecurring?: boolean;
}

export interface Budget {
    id?: string;
    category: string;
    limit: number;
    owner: string;
}

export interface SavingsGoal {
    id?: string;
    title: string;
    targetAmount: number;
    currentAmount: number;
    owner: string;
}