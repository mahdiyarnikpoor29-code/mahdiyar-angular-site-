import { Component, inject, output, signal, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService, User } from '../services/data.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in" (click)="close.emit()">
      <!-- Changed layout: overflow-y-auto is on the card itself so the avatar isn't clipped by a sub-container -->
      <div class="bg-white dark:bg-gray-900 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden overflow-y-auto max-h-[90vh] flex flex-col relative animate-scale-in" (click)="$event.stopPropagation()">
        
        <!-- Header with Cover -->
        <div class="h-32 bg-gradient-to-r from-indigo-500 to-purple-600 relative shrink-0">
          <button (click)="close.emit()" class="absolute top-4 right-4 text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-full w-8 h-8 flex items-center justify-center transition-colors z-10">
            <i class="fa-solid fa-times"></i>
          </button>
        </div>

        <div class="flex-1 pb-8">
          <!-- Profile Picture Section -->
          <div class="px-6 relative">
            <div class="-mt-12 mb-4">
              <div class="relative group inline-block">
                <div class="w-24 h-24 rounded-full border-4 border-white dark:border-gray-900 overflow-hidden bg-gray-200 dark:bg-gray-800 shadow-md">
                   @if(getAvatar()) {
                      <img [src]="getAvatar()" class="w-full h-full object-cover">
                   } @else {
                      <div class="w-full h-full {{displayUser()?.avatarColor}} flex items-center justify-center text-white text-3xl font-bold">
                         {{ displayUser()?.name?.charAt(0) }}
                      </div>
                   }
                </div>
                
                @if(isMe()) {
                  <button (click)="fileInput.click()" class="absolute bottom-0 right-0 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg border-2 border-white dark:border-gray-900 hover:bg-indigo-700 transition-colors">
                     <i class="fa-solid fa-camera text-xs"></i>
                  </button>
                  <input #fileInput type="file" class="hidden" accept="image/*" (change)="handleFileChange($event)">
                }
              </div>
            </div>
            
            <div class="mb-6">
               <h2 class="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                 {{ displayUser()?.name }}
                 @if(!isMe() && displayUser()?.lastSeen) {
                    <span class="w-2.5 h-2.5 rounded-full border border-white dark:border-gray-900" 
                          [class.bg-green-500]="isOnline(displayUser()!)" 
                          [class.bg-gray-400]="!isOnline(displayUser()!)"></span>
                 }
               </h2>
               <p class="text-indigo-600 dark:text-indigo-400 text-sm font-medium">{{ displayUser()?.email }}</p>
               
               @if(!isMe() && displayUser()?.lastSeen) {
                  <p class="text-xs text-gray-400 mt-1">
                    {{ isOnline(displayUser()!) ? 'Online Now' : 'Last seen ' + (displayUser()?.lastSeen | date:'shortTime') }}
                  </p>
               }
            </div>
          </div>

          <!-- Info Section -->
          <div class="px-6 space-y-6">
             <!-- Public Info -->
             <div class="space-y-4">
               <div>
                 <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Bio</label>
                 @if(isMe()) {
                   <textarea [(ngModel)]="bio" rows="3" placeholder="Tell us about yourself..."
                          class="w-full px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none"></textarea>
                 } @else {
                   <div class="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 text-gray-800 dark:text-gray-300 text-sm italic border border-transparent dark:border-gray-800">
                     {{ displayUser()?.bio || 'No bio provided.' }}
                   </div>
                 }
               </div>

               @if(isMe()) {
                 <div>
                   <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Display Name</label>
                   <input type="text" [(ngModel)]="name" 
                          class="w-full px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none">
                 </div>
               }
             </div>

             <!-- Security Section (Only for Me) -->
             @if(isMe()) {
               <div class="border-t border-gray-100 dark:border-gray-800 pt-4">
                 <button (click)="showPasswordSection.set(!showPasswordSection())" class="flex items-center justify-between w-full text-left text-sm font-bold text-gray-700 dark:text-gray-300">
                    <span><i class="fa-solid fa-lock mr-2"></i> Change Password</span>
                    <i class="fa-solid" [class.fa-chevron-down]="!showPasswordSection()" [class.fa-chevron-up]="showPasswordSection()"></i>
                 </button>

                 @if(showPasswordSection()) {
                   <div class="mt-4 space-y-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl animate-fade-in">
                      <input type="password" [(ngModel)]="oldPass" placeholder="Current Password" class="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                      <input type="password" [(ngModel)]="newPass" placeholder="New Password" class="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                      <input type="password" [(ngModel)]="confirmPass" placeholder="Confirm New Password" class="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                      <button (click)="changePassword()" class="w-full py-2 bg-gray-800 dark:bg-gray-700 text-white text-xs font-bold rounded-lg hover:bg-black dark:hover:bg-gray-600">Update Password</button>
                      @if(passMsg()) {
                        <p class="text-xs text-center" [class.text-green-500]="passSuccess()" [class.text-red-500]="!passSuccess()">{{ passMsg() }}</p>
                      }
                   </div>
                 }
               </div>

               <div class="pt-2 flex gap-3">
                  <button (click)="saveProfile()" class="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-500/30 active:scale-95 transition-all">
                    Save Changes
                  </button>
                  <button type="button" (click)="logout()" class="px-4 py-2.5 text-red-600 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-xl font-bold transition-colors">
                    Log Out
                  </button>
               </div>
             }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .animate-fade-in { animation: fadeIn 0.2s ease-out; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    
    .animate-scale-in { animation: scaleIn 0.2s ease-out; }
    @keyframes scaleIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  `]
})
export class ProfileComponent {
  dataService = inject(DataService);
  close = output<void>();
  
  // Optional: If provided, we view this user. If null, we view/edit 'Me'.
  targetUser = input<User | null>(null);

  displayUser = computed(() => this.targetUser() || this.dataService.currentUser());
  isMe = computed(() => {
    const current = this.dataService.currentUser();
    const target = this.displayUser();
    return current && target && current.id === target.id;
  });

  name = '';
  bio = '';
  avatarPreview = signal<string | undefined>(undefined);

  // Password State
  showPasswordSection = signal(false);
  oldPass = '';
  newPass = '';
  confirmPass = '';
  passMsg = signal('');
  passSuccess = signal(false);

  constructor() {
    // Initialize form with display user data
    // We use an effect or just simple assignment since inputs are available in constructor phase in recent Angular versions if triggered, 
    // but better to sync when displayUser changes if this component is kept alive.
    // However, for a modal that is created/destroyed, simple init logic works.
    
    // Using an effect to ensure data is loaded whenever displayUser is ready
    // Note: We need to be careful with writing to signals/properties in effects.
    // Since this is a simple form init, we can just do it once.
    
    // We'll trust the computed value is available.
  }

  // Initialize data when the component view is set up or inputs change
  ngOnInit() {
    const u = this.displayUser();
    if (u) {
      this.name = u.name;
      this.bio = u.bio || '';
      // If we have a new preview, keep it, otherwise use user's current
      if (!this.avatarPreview()) {
         this.avatarPreview.set(u.avatarBase64);
      }
    }
  }

  getAvatar() {
    return this.avatarPreview() || this.displayUser()?.avatarBase64;
  }

  isOnline(user: User): boolean {
    if (!user.lastSeen) return false;
    return (Date.now() - user.lastSeen) < 120000;
  }

  handleFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      if (file.size > 1024 * 1024) { 
        alert('Image too large. Please use an image under 1MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.avatarPreview.set(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }

  saveProfile() {
    if (!this.isMe() || !this.displayUser()) return;
    
    this.dataService.updateProfile(this.displayUser()!.id, {
      name: this.name,
      bio: this.bio,
      avatarBase64: this.avatarPreview()
    });
    this.close.emit();
  }

  changePassword() {
    this.passMsg.set('');
    if (!this.oldPass || !this.newPass || !this.confirmPass) {
      this.passSuccess.set(false);
      this.passMsg.set('All fields are required.');
      return;
    }
    if (this.newPass !== this.confirmPass) {
      this.passSuccess.set(false);
      this.passMsg.set('New passwords do not match.');
      return;
    }
    if (this.newPass.length < 4) {
      this.passSuccess.set(false);
      this.passMsg.set('Password is too short.');
      return;
    }

    const success = this.dataService.changePassword(this.oldPass, this.newPass);
    if (success) {
      this.passSuccess.set(true);
      this.passMsg.set('Password updated successfully!');
      this.oldPass = ''; this.newPass = ''; this.confirmPass = '';
    } else {
      this.passSuccess.set(false);
      this.passMsg.set('Incorrect current password.');
    }
  }

  logout() {
    this.close.emit();
    this.dataService.logout();
  }
}
