import { Injectable } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, addDoc, deleteDoc, doc, onSnapshot, updateDoc, Timestamp } from 'firebase/firestore';
import { BehaviorSubject } from 'rxjs';
import { Transaction, Budget, SavingsGoal } from '../models/finance.models';

@Injectable({
    providedIn: 'root'
})
export class FinanceService {
    private db: any;
    private auth: any;
    private appId: string = 'default-app';
    private firebaseUid: string | null = null;
    private currentUserEmail: string | null = localStorage.getItem('budget_app_current_email');
    private firestoreUnsubscribes: (() => void)[] = [];


    private transactionsSubject = new BehaviorSubject<Transaction[]>([]);
    transactions$ = this.transactionsSubject.asObservable();

    private budgetsSubject = new BehaviorSubject<Budget[]>([]);
    budgets$ = this.budgetsSubject.asObservable();

    private goalsSubject = new BehaviorSubject<SavingsGoal[]>([]);
    goals$ = this.goalsSubject.asObservable();

    public userState$ = new BehaviorSubject<string | null>(this.currentUserEmail);

    constructor() {
        const firebaseConfig = {
            apiKey: "AIzaSyD4S8jBRMp8BqTQfDpTOsSMCDEqbZ7026M",
            authDomain: "budget-app-e16f5.firebaseapp.com",
            projectId: "budget-app-e16f5",
            storageBucket: "budget-app-e16f5.firebasestorage.app",
            messagingSenderId: "255944707218",
            appId: "1:255944707218:web:ca6584bba66e1e2260aa4b",
            measurementId: "G-N49Y51H3WT"
        };

        const app = initializeApp(firebaseConfig);
        this.auth = getAuth(app);
        this.db = getFirestore(app);

        this.initAuth();
    }

    private async initAuth() {
        try {
            await signInAnonymously(this.auth);
        } catch (e) { console.error(e); }

        onAuthStateChanged(this.auth, (user) => {
            if (user) {
                this.firebaseUid = user.uid;
                if (this.currentUserEmail) {
                    this.subscribeToData();
                }
            }
        });
    }

    async registerUser(email: string, pass: string) {
        const users = JSON.parse(localStorage.getItem('budget_app_users_db') || '[]');
        const exists = users.find((u: any) => u.email === email);
        if (exists) throw { message: 'Email already registered' };
        users.push({ email, password: pass });
        localStorage.setItem('budget_app_users_db', JSON.stringify(users));
        this.setSession(email);
    }

    async loginUser(email: string, pass: string) {
        const users = JSON.parse(localStorage.getItem('budget_app_users_db') || '[]');
        const user = users.find((u: any) => u.email === email && u.password === pass);
        if (!user) throw { message: 'Invalid email or password' };
        this.setSession(email);
    }

    logoutUser() {
        this.currentUserEmail = null;
        localStorage.removeItem('budget_app_current_email');
        this.userState$.next(null);
        this.cleanupListeners();
        this.transactionsSubject.next([]);
        this.budgetsSubject.next([]);
        this.goalsSubject.next([]);
    }

    private setSession(email: string) {
        this.currentUserEmail = email;
        localStorage.setItem('budget_app_current_email', email);
        this.userState$.next(email);
        if (this.firebaseUid) this.subscribeToData();
    }

    private cleanupListeners() {
        this.firestoreUnsubscribes.forEach(unsub => unsub());
        this.firestoreUnsubscribes = [];
    }

    private subscribeToData() {
        if (!this.firebaseUid || !this.currentUserEmail) return;
        this.cleanupListeners();

        const transRef = collection(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'transactions');
        this.firestoreUnsubscribes.push(onSnapshot(transRef, (snapshot) => {
            const allData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
            const userData = allData.filter(t => t.owner === this.currentUserEmail).sort((a, b) => (b.date?.seconds || 0) - (a.date?.seconds || 0));
            this.transactionsSubject.next(userData);
        }));

        const budgetRef = collection(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'budgets');
        this.firestoreUnsubscribes.push(onSnapshot(budgetRef, (snapshot) => {
            const allData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Budget));
            this.budgetsSubject.next(allData.filter(b => b.owner === this.currentUserEmail));
        }));

        const goalRef = collection(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'goals');
        this.firestoreUnsubscribes.push(onSnapshot(goalRef, (snapshot) => {
            const allData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SavingsGoal));
            this.goalsSubject.next(allData.filter(g => g.owner === this.currentUserEmail));
        }));
    }

    async addTransaction(t: Partial<Transaction>) {
        if (!this.firebaseUid) return;
        await addDoc(collection(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'transactions'), {
            ...t, owner: this.currentUserEmail, date: Timestamp.now()
        });
    }

    async updateTransaction(id: string, data: Partial<Transaction>) {
        if (!this.firebaseUid) return;
        await updateDoc(doc(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'transactions', id), data);
    }

    async deleteTransaction(id: string) {
        if (!this.firebaseUid) return;
        await deleteDoc(doc(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'transactions', id));
    }

    async addBudget(b: Partial<Budget>) {
        if (!this.firebaseUid) return;
        await addDoc(collection(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'budgets'), { ...b, owner: this.currentUserEmail });
    }

    async deleteBudget(id: string) {
        if (!this.firebaseUid) return;
        await deleteDoc(doc(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'budgets', id));
    }

    async addGoal(g: Partial<SavingsGoal>) {
        if (!this.firebaseUid) return;
        await addDoc(collection(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'goals'), { ...g, owner: this.currentUserEmail });
    }

    async updateGoalAmount(id: string, newAmount: number) {
        if (!this.firebaseUid) return;
        await updateDoc(doc(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'goals', id), { currentAmount: newAmount });
    }

    async deleteGoal(id: string) {
        if (!this.firebaseUid) return;
        await deleteDoc(doc(this.db, 'artifacts', this.appId, 'users', this.firebaseUid, 'goals', id));
    }
}