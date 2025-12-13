// import { Component, signal } from '@angular/core';
// import { RouterOutlet } from '@angular/router';

// @Component({
//   selector: 'app-root',
//   imports: [RouterOutlet],
//   templateUrl: './app.html',
//   styleUrl: './app.css'
// })
// export class App {
//   protected readonly title = signal('HCI-project');
// }
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FinanceService } from './core/services/finance.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class AppComponent {
  financeService = inject(FinanceService);
  router = inject(Router);
  mobileMenuOpen = false;

  user$ = this.financeService.userState$;

  logout() {
    this.financeService.logoutUser();
    this.router.navigate(['/login']);
    this.mobileMenuOpen = false;
  }
}