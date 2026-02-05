import { Component, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NovelListComponent } from './components/novel-list.component';
import { NovelEditorComponent } from './components/novel-editor.component';
import { ChatComponent } from './components/chat.component';
import { AuthComponent } from './components/auth.component';
import { ProfileComponent } from './components/profile.component';
import { DataService } from './services/data.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, NovelListComponent, NovelEditorComponent, ChatComponent, AuthComponent, ProfileComponent],
  template: `
    @if (!dataService.currentUser()) {
       <!-- Auth Screen if not logged in -->
       <app-auth></app-auth>
    } @else {
      <!-- Main Application -->
      <!-- Fixed: dark:bg-gray-950 ensures contrast against dark:bg-gray-900 components -->
      <div class="h-[100dvh] w-full flex flex-col bg-[#f3f4f6] dark:bg-gray-950 text-gray-800 dark:text-gray-100 font-sans transition-colors duration-300 overflow-hidden">
        
        <!-- Top Navigation -->
        <nav class="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center justify-between shadow-sm z-30 shrink-0 transition-colors duration-300 relative">
          <div class="flex items-center gap-3">
             <div class="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white text-lg shadow-lg shadow-indigo-500/30">
               <i class="fa-solid fa-feather-pointed"></i>
             </div>
             <div class="flex flex-col">
               <h1 class="font-bold text-sm tracking-tight text-gray-900 dark:text-white leading-none mb-0.5">Novel Mate</h1>
               <span class="text-[10px] text-gray-500 dark:text-gray-400">Mahdiyar & M.Saleh</span>
             </div>
          </div>

          <!-- Desktop Tabs (Hidden on Mobile) -->
          <div class="hidden md:flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-lg absolute left-1/2 transform -translate-x-1/2">
               <button (click)="activeTab.set('chat')" 
                       class="px-6 py-1.5 rounded-md text-sm font-medium transition-all"
                       [class.bg-white]="activeTab() === 'chat'"
                       [class.dark:bg-gray-700]="activeTab() === 'chat'"
                       [class.shadow-sm]="activeTab() === 'chat'"
                       [class.text-indigo-600]="activeTab() === 'chat'"
                       [class.dark:text-white]="activeTab() === 'chat'"
                       [class.text-gray-500]="activeTab() !== 'chat'">
                 <i class="fa-solid fa-comments mr-2"></i> Messenger
               </button>
               <button (click)="activeTab.set('novels')" 
                       class="px-6 py-1.5 rounded-md text-sm font-medium transition-all"
                       [class.bg-white]="activeTab() === 'novels'"
                       [class.dark:bg-gray-700]="activeTab() === 'novels'"
                       [class.shadow-sm]="activeTab() === 'novels'"
                       [class.text-indigo-600]="activeTab() === 'novels'"
                       [class.dark:text-white]="activeTab() === 'novels'"
                       [class.text-gray-500]="activeTab() !== 'novels'">
                 <i class="fa-solid fa-book-open mr-2"></i> Novel Hub
               </button>
          </div>

          <!-- Right Side: User & Theme -->
          <div class="flex items-center gap-3">
             <!-- Dark Mode Toggle -->
             <button (click)="dataService.toggleDarkMode()" 
                     class="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-yellow-400 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center justify-center transition-colors active:scale-95">
                @if(dataService.darkMode()) {
                  <i class="fa-solid fa-sun"></i>
                } @else {
                  <i class="fa-solid fa-moon"></i>
                }
             </button>

             <!-- Profile Trigger -->
             @if (dataService.currentUser(); as user) {
               <button (click)="showProfile.set(true)"
                       class="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ring-2 ring-offset-1 ring-indigo-500 dark:ring-offset-gray-900 cursor-pointer overflow-hidden shadow-sm">
                   @if(user.avatarBase64) {
                      <img [src]="user.avatarBase64" class="w-full h-full object-cover">
                   } @else {
                      <div class="w-full h-full {{user.avatarColor}} text-white text-xs flex items-center justify-center font-bold">
                        {{ user.name.charAt(0) }}
                      </div>
                   }
               </button>
             }
          </div>
        </nav>

        <!-- Main Content Area -->
        <div class="flex-1 overflow-hidden relative w-full pb-[64px] md:pb-0">
           @if (activeTab() === 'chat') {
             <div class="h-full w-full p-0 md:p-6 animate-fade-in">
               <app-chat></app-chat>
             </div>
           } @else {
             <div class="h-full w-full p-0 md:p-6 animate-fade-in flex flex-col">
                @if (activeNovelId()) {
                  <app-novel-editor [novelId]="activeNovelId()!" (back)="activeNovelId.set(null)" class="h-full block"></app-novel-editor>
                } @else {
                   <div class="h-full flex flex-col">
                      <header class="p-4 md:mb-6 flex items-center justify-between shrink-0 bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm md:bg-transparent">
                         <div>
                           <h2 class="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">Library</h2>
                           <p class="text-xs md:text-sm text-gray-500 dark:text-gray-400">Explore and manage shared stories</p>
                         </div>
                      </header>
                      <div class="flex-1 overflow-y-auto">
                        <app-novel-list (selectNovel)="activeNovelId.set($event)"></app-novel-list>
                      </div>
                   </div>
                }
             </div>
           }
        </div>

        <!-- Mobile Bottom Navigation (Fixed) -->
        <div class="md:hidden fixed bottom-0 left-0 right-0 h-[64px] bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 flex justify-around items-center z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
           <button (click)="activeTab.set('chat')" 
                   class="flex flex-col items-center justify-center gap-1 w-full h-full active:bg-gray-50 dark:active:bg-gray-800 transition-colors"
                   [class.text-indigo-600]="activeTab() === 'chat'"
                   [class.dark:text-indigo-400]="activeTab() === 'chat'"
                   [class.text-gray-400]="activeTab() !== 'chat'">
             <div class="relative">
               <i class="fa-solid fa-comments text-xl"></i>
             </div>
             <span class="text-[10px] font-medium">Messenger</span>
           </button>
           
           <div class="w-px h-6 bg-gray-200 dark:bg-gray-700"></div>

           <button (click)="activeTab.set('novels')" 
                   class="flex flex-col items-center justify-center gap-1 w-full h-full active:bg-gray-50 dark:active:bg-gray-800 transition-colors"
                   [class.text-indigo-600]="activeTab() === 'novels'"
                   [class.dark:text-indigo-400]="activeTab() === 'novels'"
                   [class.text-gray-400]="activeTab() !== 'novels'">
             <i class="fa-solid fa-book-open text-xl"></i>
             <span class="text-[10px] font-medium">Stories</span>
           </button>
        </div>
      </div>

      <!-- Profile Modal -->
      @if (showProfile()) {
         <app-profile (close)="showProfile.set(false)"></app-profile>
      }
    }
  `,
  styles: [`
    .animate-fade-in { animation: fadeIn 0.3s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class AppComponent {
  dataService = inject(DataService);
  
  activeTab = signal<'chat' | 'novels'>('novels');
  activeNovelId = signal<string | null>(null);
  showProfile = signal(false);

  constructor() {
    // Automatically reset state when user logs out
    effect(() => {
      if (!this.dataService.currentUser()) {
        this.showProfile.set(false);
        this.activeNovelId.set(null);
        this.activeTab.set('novels');
      }
    }, { allowSignalWrites: true });
  }
}