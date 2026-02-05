
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../services/data.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4 transition-colors duration-300 py-10">
      <div class="max-w-md w-full bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-8 border border-gray-100 dark:border-gray-800 relative overflow-hidden">
        
        <!-- Decorative background element -->
        <div class="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500"></div>

        <div class="text-center mb-8">
          <div class="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-3xl mx-auto shadow-lg shadow-indigo-500/30 mb-4 transform rotate-3 hover:rotate-6 transition-transform">
             <i class="fa-solid fa-feather-pointed"></i>
          </div>
          <h1 class="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Novel Mate</h1>
          <p class="text-gray-500 dark:text-gray-400 mt-2 text-sm">Collaborative Writing Platform</p>
        </div>

        <div class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1.5 tracking-wider">Email Address</label>
            <input type="email" [(ngModel)]="email" 
                   placeholder="e.g. name@example.com"
                   class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all">
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1.5 tracking-wider">Password</label>
            <div class="relative">
              <input [type]="showPassword() ? 'text' : 'password'" [(ngModel)]="password" (keydown.enter)="handleLogin()"
                     placeholder="Enter your password"
                     class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all pr-10">
              <button (click)="showPassword.set(!showPassword())" class="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                <i class="fa-solid" [class.fa-eye]="!showPassword()" [class.fa-eye-slash]="showPassword()"></i>
              </button>
            </div>
          </div>

          @if(error()) {
            <div class="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm text-center border border-red-100 dark:border-red-900/50 animate-pulse">
              {{ error() }}
            </div>
          }

          <button (click)="handleLogin()" 
                  class="w-full py-3.5 rounded-xl bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 hover:shadow-indigo-500/50 active:scale-95 transition-all mt-2 text-sm tracking-wide">
            Sign In
          </button>
        </div>
        
        <div class="mt-8 text-center">
           <p class="text-xs text-gray-400">
             Build v1.3 • Ready for Mobile
           </p>
        </div>
      </div>
    </div>
  `
})
export class AuthComponent {
  dataService = inject(DataService);
  email = '';
  password = '';
  error = signal('');
  showPassword = signal(false);

  handleLogin() {
    if (!this.email || !this.password) {
      this.error.set('Please enter both email and password.');
      return;
    }
    
    const success = this.dataService.login(this.email.trim(), this.password);
    if (success) {
      this.error.set('');
    } else {
      this.error.set('Invalid credentials. If this is your first time, check with the admin.');
    }
  }
}
