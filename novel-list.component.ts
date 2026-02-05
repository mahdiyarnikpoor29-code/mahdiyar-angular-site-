
import { Component, inject, output, signal, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService, Novel } from '../services/data.service';

@Component({
  selector: 'app-novel-list',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule],
  template: `
    <div class="flex flex-col h-full relative" (click)="closeMenu()">
      <!-- Section Tabs -->
      <div class="flex gap-4 mb-4 md:mb-6 border-b border-gray-200 dark:border-gray-800 px-4 md:px-6 shrink-0 bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm md:bg-transparent sticky top-0 z-10">
         <button (click)="viewMode.set('workspace'); closeMenu()" 
                 class="pb-3 px-2 font-medium text-sm transition-colors relative"
                 [class.text-indigo-600]="viewMode() === 'workspace'"
                 [class.dark:text-indigo-400]="viewMode() === 'workspace'"
                 [class.text-gray-500]="viewMode() !== 'workspace'">
            My Workspace
            @if(viewMode() === 'workspace') { <div class="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 dark:bg-indigo-400 rounded-t-full"></div> }
         </button>
         <button (click)="viewMode.set('shared'); closeMenu()" 
                 class="pb-3 px-2 font-medium text-sm transition-colors relative"
                 [class.text-indigo-600]="viewMode() === 'shared'"
                 [class.dark:text-indigo-400]="viewMode() === 'shared'"
                 [class.text-gray-500]="viewMode() !== 'shared'">
            Shared Library
            @if(viewMode() === 'shared') { <div class="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 dark:bg-indigo-400 rounded-t-full"></div> }
         </button>
      </div>

      <div class="flex-1 overflow-y-auto px-4 md:px-6 pb-20">
        
        <!-- WORKSPACE VIEW -->
        @if(viewMode() === 'workspace') {
          <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
            <!-- Create New Book -->
            <div class="group cursor-pointer aspect-[2/3] bg-gray-100 dark:bg-gray-800 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-r-xl rounded-l-sm flex flex-col items-center justify-center text-gray-400 hover:border-indigo-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-gray-700 transition-all duration-300 shadow-sm relative active:scale-95"
                 (click)="showCreateModal.set(true)">
              <div class="absolute left-0 top-0 bottom-0 w-2 md:w-3 bg-gray-300 dark:bg-gray-600 rounded-l-sm"></div>   
              <div class="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white dark:bg-gray-600 group-hover:bg-indigo-100 flex items-center justify-center mb-2 transition-colors shadow-sm">
                  <i class="fa-solid fa-plus text-lg md:text-xl"></i>
              </div>
              <span class="font-bold text-xs md:text-sm text-center px-4">New Draft</span>
            </div>

            <!-- My Novels -->
            @for (novel of myNovels(); track novel.id) {
              <div class="group relative perspective-1000 cursor-pointer select-none" (click)="selectNovel.emit(novel.id)">
                 <div class="relative aspect-[2/3] transition-transform duration-500 transform-style-3d group-hover:-translate-y-2 group-hover:shadow-2xl shadow-md rounded-r-xl rounded-l-sm overflow-hidden bg-white dark:bg-gray-800">
                     <!-- Book Spine & Effects -->
                     <div class="absolute left-0 top-0 bottom-0 w-2 md:w-3 bg-gradient-to-r from-white/30 to-black/10 z-20 pointer-events-none border-r border-white/10 mix-blend-overlay"></div>
                     <div class="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent pointer-events-none z-10"></div>

                     <!-- Cover Content -->
                     <div class="absolute inset-0 {{novel.coverColor}} flex flex-col p-3 md:p-4 text-white">
                        
                        <!-- Top Row: Status & Menu -->
                        <div class="flex justify-between items-start z-30 relative">
                           <!-- Status Badge -->
                           @if(novel.status === 'published') {
                             <span class="text-[9px] font-bold bg-green-500 text-white px-2 py-0.5 rounded shadow-sm border border-green-400/50">
                               SHARED
                             </span>
                           } @else {
                             <span class="text-[9px] font-bold bg-black/30 text-white/80 px-2 py-0.5 rounded border border-white/10">
                               DRAFT
                             </span>
                           }

                           <!-- Context Menu Trigger -->
                           <button (click)="toggleMenu($event, novel.id)" 
                                   class="w-7 h-7 rounded-full bg-black/20 hover:bg-black/40 flex items-center justify-center text-white transition-colors backdrop-blur-sm">
                             <i class="fa-solid fa-ellipsis-vertical text-xs"></i>
                           </button>

                           <!-- Dropdown Menu (Positioned relative to button parent in DOM flow, but visually over) -->
                           @if(activeMenuId() === novel.id) {
                             <div class="absolute top-8 right-0 w-36 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-100 dark:border-gray-700 py-1.5 z-50 animate-fade-in origin-top-right"
                                  (click)="$event.stopPropagation()">
                                
                                <button (click)="togglePublish(novel.id); closeMenu()" 
                                        class="w-full text-left px-3 py-2 text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors"
                                        [class.text-green-600]="novel.status === 'draft'"
                                        [class.text-amber-600]="novel.status === 'published'">
                                   @if(novel.status === 'draft') {
                                     <i class="fa-solid fa-share-nodes w-4 text-center"></i> Share
                                   } @else {
                                     <i class="fa-solid fa-eye-slash w-4 text-center"></i> Unshare
                                   }
                                </button>
                                
                                <div class="h-px bg-gray-100 dark:bg-gray-700 my-1"></div>
                                
                                <button (click)="confirmDelete(novel.id); closeMenu()" 
                                        class="w-full text-left px-3 py-2 text-xs font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 transition-colors">
                                   <i class="fa-solid fa-trash w-4 text-center"></i> Delete
                                </button>
                             </div>
                           }
                        </div>

                        <!-- Title -->
                        <div class="flex-1 flex flex-col items-center justify-center text-center mt-2">
                           <h3 class="font-serif font-bold text-lg md:text-xl lg:text-2xl drop-shadow-md leading-tight line-clamp-4 break-words w-full">
                             {{ novel.title }}
                           </h3>
                           <div class="w-12 h-0.5 bg-white/60 my-3 rounded-full"></div>
                        </div>

                        <!-- Footer -->
                        <div class="mt-auto text-center opacity-75">
                           <span class="text-[10px] uppercase tracking-widest font-medium">Vol. {{ novel.volumes.length }}</span>
                        </div>
                     </div>
                 </div>
              </div>
            }
          </div>
          
          @if(myNovels().length === 0) {
            <div class="flex flex-col items-center justify-center py-10 opacity-50">
               <p class="text-sm">You haven't created any stories yet.</p>
            </div>
          }
        }

        <!-- SHARED LIBRARY VIEW -->
        @if(viewMode() === 'shared') {
           <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
             @for (novel of sharedNovels(); track novel.id) {
               @let author = dataService.getUser(novel.authorId);
               
               <div class="group relative perspective-1000 cursor-pointer select-none" (click)="selectNovel.emit(novel.id)">
                  <div class="relative aspect-[2/3] transition-transform duration-500 transform-style-3d group-hover:-translate-y-2 group-hover:shadow-2xl shadow-md rounded-r-xl rounded-l-sm overflow-hidden bg-white dark:bg-gray-800">
                      <!-- Book Spine & Effects -->
                      <div class="absolute left-0 top-0 bottom-0 w-2 md:w-3 bg-gradient-to-r from-white/30 to-black/10 z-20 pointer-events-none border-r border-white/10 mix-blend-overlay"></div>
                      <div class="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent pointer-events-none z-10"></div>
                      
                      <div class="absolute inset-0 {{novel.coverColor}} flex flex-col p-4 text-white">
                         
                         <!-- Author Badge (Top) -->
                         <div class="absolute top-3 left-0 right-0 flex justify-center z-30">
                            <div class="flex items-center gap-1.5 bg-black/40 px-2 py-1 rounded-full backdrop-blur-md border border-white/10 shadow-sm">
                               <div class="w-4 h-4 rounded-full {{author?.avatarColor}} text-[8px] flex items-center justify-center font-bold ring-1 ring-white/30">
                                 {{ author?.name?.charAt(0) }}
                               </div>
                               <span class="text-[10px] font-bold truncate max-w-[80px]">{{ author?.name }}</span>
                            </div>
                         </div>

                         <!-- Title -->
                         <div class="relative z-10 flex flex-col h-full items-center justify-center text-center mt-4">
                            <h3 class="font-serif font-bold text-lg md:text-xl lg:text-2xl drop-shadow-md leading-tight line-clamp-4 break-words">
                              {{ novel.title }}
                            </h3>
                            <div class="w-8 h-0.5 bg-white/50 my-3"></div>
                         </div>

                         <!-- Footer -->
                         <div class="mt-auto text-center">
                            <span class="text-[9px] uppercase tracking-wider opacity-80 border border-white/30 px-2 py-0.5 rounded">Read Now</span>
                         </div>
                      </div>
                  </div>
               </div>
             }
           </div>

           @if(sharedNovels().length === 0) {
             <div class="flex flex-col items-center justify-center py-20 text-gray-400">
                <i class="fa-solid fa-box-open text-4xl mb-3"></i>
                <p class="text-lg font-medium">No shared stories yet</p>
                <p class="text-sm">Wait for your friend to publish a novel!</p>
             </div>
           }
        }
      </div>
    </div>

    <!-- Toast Notification -->
    @if(toastMessage()) {
      <div class="fixed bottom-20 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white px-4 py-2 rounded-full shadow-lg text-sm font-medium animate-fade-in z-[100] flex items-center gap-2">
         <i class="fa-solid fa-circle-check text-green-400"></i>
         {{ toastMessage() }}
      </div>
    }

    <!-- Create Modal -->
    @if (showCreateModal()) {
      <div class="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4" (click)="showCreateModal.set(false)">
        <div class="bg-white dark:bg-gray-900 w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-6 shadow-2xl border-t border-gray-200 dark:border-gray-800 md:border-t-0 animate-slide-up md:animate-scale-in" (click)="$event.stopPropagation()">
           <div class="md:hidden w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-6"></div>
           <div class="flex justify-between items-center mb-6">
              <h3 class="text-xl font-bold text-gray-800 dark:text-white">Create New Novel</h3>
              <button (click)="showCreateModal.set(false)" class="hidden md:block text-gray-400 hover:text-red-500"><i class="fa-solid fa-times text-xl"></i></button>
           </div>
           
           <div class="space-y-4">
             <div>
               <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
               <input type="text" [(ngModel)]="newTitle" placeholder="e.g. The Lost City" 
                      class="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-lg">
             </div>
             <div>
               <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Synopsis</label>
               <textarea [(ngModel)]="newDesc" rows="3" placeholder="Brief description of the story..." 
                         class="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:bg-white dark:focus:bg-gray-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"></textarea>
             </div>
           </div>

           <div class="flex justify-end gap-3 mt-8 pb-4 md:pb-0 safe-area-bottom">
             <button (click)="showCreateModal.set(false)" class="px-5 py-3 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 font-medium">Cancel</button>
             <button (click)="createNovel()" 
                     [disabled]="!newTitle"
                     class="px-8 py-3 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-lg shadow-indigo-500/30 flex-1 md:flex-none">
               Create Draft
             </button>
           </div>
        </div>
      </div>
    }

    <!-- Delete Confirmation Modal -->
    @if (confirmDeleteId()) {
      <div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in" (click)="confirmDeleteId.set(null)">
         <div class="bg-white dark:bg-gray-900 w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-scale-in" (click)="$event.stopPropagation()">
            <div class="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 flex items-center justify-center mb-4 mx-auto">
               <i class="fa-solid fa-triangle-exclamation text-xl"></i>
            </div>
            <h3 class="text-lg font-bold text-center text-gray-900 dark:text-white mb-2">Delete Novel?</h3>
            <p class="text-sm text-center text-gray-500 dark:text-gray-400 mb-6">
              Are you sure you want to delete this novel? This action cannot be undone.
            </p>
            <div class="flex gap-3">
               <button (click)="confirmDeleteId.set(null)" class="flex-1 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium">Cancel</button>
               <button (click)="performDelete()" class="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-bold shadow-lg shadow-red-500/30">Delete</button>
            </div>
         </div>
      </div>
    }
  `,
  styles: [`
    .perspective-1000 { perspective: 1000px; }
    .transform-style-3d { transform-style: preserve-3d; }
    
    .animate-scale-in { animation: scaleIn 0.2s ease-out; }
    @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }

    .animate-slide-up { animation: slideUp 0.3s ease-out; }
    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
    
    .animate-fade-in { animation: fadeIn 0.2s ease-out; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  `]
})
export class NovelListComponent {
  dataService = inject(DataService);
  selectNovel = output<string>();

  viewMode = signal<'workspace' | 'shared'>('workspace');
  showCreateModal = signal(false);
  confirmDeleteId = signal<string | null>(null);
  
  // UI States
  activeMenuId = signal<string | null>(null);
  toastMessage = signal<string | null>(null);

  newTitle = '';
  newDesc = '';

  // Filter novels based on the current user
  myNovels = computed(() => 
    this.dataService.novels().filter(n => n.authorId === this.dataService.currentUser()?.id)
  );

  sharedNovels = computed(() => 
    this.dataService.novels().filter(n => n.authorId !== this.dataService.currentUser()?.id && n.status === 'published')
  );

  createNovel() {
    if (!this.newTitle) return;
    const id = this.dataService.addNovel(this.newTitle, this.newDesc);
    this.newTitle = '';
    this.newDesc = '';
    this.showCreateModal.set(false);
    
    setTimeout(() => {
        this.selectNovel.emit(id);
    }, 100);
  }

  toggleMenu(e: Event, id: string) {
    e.stopPropagation();
    if (this.activeMenuId() === id) {
      this.activeMenuId.set(null);
    } else {
      this.activeMenuId.set(id);
    }
  }

  closeMenu() {
    this.activeMenuId.set(null);
  }

  confirmDelete(id: string) {
    this.confirmDeleteId.set(id);
  }

  performDelete() {
    const id = this.confirmDeleteId();
    if (id) {
      this.dataService.deleteNovel(id);
      this.confirmDeleteId.set(null);
      this.showToast('Novel deleted');
    }
  }

  togglePublish(id: string) {
    const novel = this.dataService.novels().find(n => n.id === id);
    if (novel) {
      this.dataService.togglePublishStatus(id);
      const newStatus = novel.status === 'draft' ? 'Shared to Library' : 'Unshared from Library';
      this.showToast(newStatus);
    }
  }

  showToast(msg: string) {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }
}
