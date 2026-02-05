
import { Component, inject, input, output, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService, Novel, Volume, Chapter } from '../services/data.service';
import { GeminiService } from '../services/gemini.service';

@Component({
  selector: 'app-novel-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (novel(); as currentNovel) {
      <div class="h-full flex flex-row overflow-hidden bg-white dark:bg-gray-900 md:rounded-2xl md:shadow-sm md:border md:border-gray-200 md:dark:border-gray-800 transition-colors duration-300 relative">
        
        <!-- Sidebar: Table of Contents -->
        <div class="flex flex-col border-r border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 transition-all duration-300 absolute inset-0 z-20 md:static md:w-80"
             [class.translate-x-0]="!activeChapter() && !isDesktop()"
             [class.-translate-x-full]="activeChapter() && !isDesktop()"
             [class.md:translate-x-0]="true">
             
          <!-- Header -->
          <div class="p-4 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shrink-0">
             <div class="flex items-center justify-between mb-4">
                <button (click)="back.emit()" class="text-sm text-indigo-600 dark:text-indigo-400 flex items-center gap-1 hover:underline font-bold px-2 py-1 -ml-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/20">
                  <i class="fa-solid fa-arrow-left"></i> Library
                </button>
                
                <div class="flex items-center gap-2">
                   @if(canEdit()) {
                    <button (click)="openNovelSettings(currentNovel)" 
                            class="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 flex items-center justify-center transition-colors">
                      <i class="fa-solid fa-gear"></i>
                    </button>
                   }
                </div>
             </div>
             
             <div class="flex items-center justify-between gap-3">
               <div class="flex-1 min-w-0">
                  <h2 class="font-serif font-bold text-gray-900 dark:text-gray-100 truncate text-xl leading-tight">
                    {{ currentNovel.title }}
                  </h2>
                  <div class="flex items-center gap-2 mt-1">
                     <span class="text-[10px] px-2 py-0.5 rounded-full font-bold border transition-colors"
                          [class.bg-green-100]="currentNovel.status === 'published'"
                          [class.text-green-700]="currentNovel.status === 'published'"
                          [class.border-green-200]="currentNovel.status === 'published'"
                          [class.bg-gray-100]="currentNovel.status === 'draft'"
                          [class.text-gray-600]="currentNovel.status === 'draft'"
                          [class.border-gray-200]="currentNovel.status === 'draft'">
                       {{ currentNovel.status === 'published' ? 'Shared' : 'Draft' }}
                     </span>
                     <span class="text-[10px] text-gray-400">{{ currentNovel.volumes.length }} Vols</span>
                  </div>
               </div>
               
               @if(canEdit()) {
               <button (click)="openAddVolumeModal()" 
                       class="shrink-0 w-10 h-10 rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 flex items-center justify-center hover:bg-indigo-700 active:scale-95 transition-all">
                 <i class="fa-solid fa-folder-plus text-lg"></i>
               </button>
               }
             </div>
          </div>

          <!-- Tree -->
          <div class="flex-1 overflow-y-auto p-3 space-y-3 pb-20">
            @for (vol of currentNovel.volumes; track vol.id) {
              <div class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm transition-shadow hover:shadow-md">
                <div class="p-3 flex items-center justify-between cursor-pointer select-none group transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50"
                     (click)="toggleVolume(vol)">
                   <div class="flex items-center gap-3 overflow-hidden flex-1">
                     <div class="w-6 h-6 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-500 flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-book text-xs"></i>
                     </div>
                     <span class="font-bold text-sm text-gray-800 dark:text-gray-200 truncate">{{ vol.title }}</span>
                   </div>
                   
                   <div class="flex items-center gap-1">
                      @if(canEdit()) {
                      <!-- Visible edit button for volume renaming -->
                      <button (click)="$event.stopPropagation(); openEditVolumeModal(vol)"
                              class="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors" title="Rename Volume">
                        <i class="fa-solid fa-pen text-xs"></i>
                      </button>
                      <button (click)="$event.stopPropagation(); openAddChapterModal(vol.id)" 
                              class="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors" title="Add Chapter">
                        <i class="fa-solid fa-plus text-sm"></i>
                      </button>
                      <button (click)="$event.stopPropagation(); promptDeleteVolume(currentNovel.id, vol.id)"
                              class="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete Volume">
                        <i class="fa-solid fa-trash text-xs"></i>
                      </button>
                      }
                      <i class="fa-solid text-gray-300 dark:text-gray-600 text-[10px] w-6 text-center transition-transform duration-200"
                        [class.fa-chevron-down]="vol.isExpanded"
                        [class.fa-chevron-right]="!vol.isExpanded"></i>
                   </div>
                </div>

                @if (vol.isExpanded) {
                  <div class="bg-gray-50 dark:bg-gray-900 border-t border-gray-100 dark:border-gray-700">
                    @for (chap of vol.chapters; track chap.id) {
                      <div class="pl-4 pr-2 py-2 flex items-center justify-between cursor-pointer transition-colors"
                           [class.bg-indigo-50]="selectedChapterId() === chap.id"
                           [class.dark:bg-indigo-900]="selectedChapterId() === chap.id"
                           [class.text-indigo-700]="selectedChapterId() === chap.id"
                           [class.dark:text-indigo-300]="selectedChapterId() === chap.id"
                           [class.hover:bg-gray-100]="selectedChapterId() !== chap.id"
                           [class.dark:hover:bg-gray-700]="selectedChapterId() !== chap.id"
                           (click)="selectChapter(vol.id, chap)">
                         
                         <div class="flex items-center gap-3 overflow-hidden flex-1 pl-2 border-l-2" 
                              [class.border-indigo-500]="selectedChapterId() === chap.id"
                              [class.border-transparent]="selectedChapterId() !== chap.id">
                           <span class="text-sm truncate" 
                                 [class.font-medium]="selectedChapterId() === chap.id" 
                                 [class.text-gray-600]="selectedChapterId() !== chap.id"
                                 [class.dark:text-gray-400]="selectedChapterId() !== chap.id">
                             {{ chap.title }}
                           </span>
                         </div>
                         
                         @if(canEdit()) {
                         <button (click)="$event.stopPropagation(); promptDeleteChapter(currentNovel.id, vol.id, chap.id)" 
                                 class="w-7 h-7 flex items-center justify-center text-gray-300 hover:text-red-500 dark:hover:text-red-400 transition-colors">
                           <i class="fa-regular fa-trash-can text-xs"></i>
                         </button>
                         }
                      </div>
                    }
                    @if (vol.chapters.length === 0 && canEdit()) {
                       <button (click)="openAddChapterModal(vol.id)" class="w-full py-3 text-xs text-center text-gray-400 hover:text-indigo-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center justify-center gap-2">
                          <i class="fa-solid fa-plus"></i> Add first chapter
                       </button>
                    }
                  </div>
                }
              </div>
            }
            
            @if (currentNovel.volumes.length === 0) {
              <div class="flex flex-col items-center justify-center py-10 px-4 text-center border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50/50 dark:bg-gray-800/30">
                <div class="w-14 h-14 bg-indigo-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-3 text-indigo-500">
                  <i class="fa-solid fa-folder-plus text-2xl"></i>
                </div>
                <h3 class="text-sm font-bold text-gray-900 dark:text-gray-200">No Volumes Yet</h3>
                <p class="text-xs text-gray-500 dark:text-gray-400 mb-4 mt-1">Organize your story into volumes.</p>
                @if(canEdit()) {
                <button (click)="openAddVolumeModal()" class="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg shadow-md shadow-indigo-500/20 active:scale-95 transition-all">
                  Create First Volume
                </button>
                }
              </div>
            }
          </div>
        </div>

        <!-- Editor/Reader Area -->
        <div class="flex-1 flex flex-col h-full overflow-hidden relative bg-[#fcfbf9] dark:bg-[#1e1e1e] w-full absolute inset-0 md:static transition-transform duration-300 z-30 md:z-auto"
             [class.translate-x-full]="!activeChapter() && !isDesktop()"
             [class.translate-x-0]="activeChapter() || isDesktop()">
          
          @if (activeChapter(); as chapter) {
             <!-- Toolbar -->
             <div class="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-3 py-2 md:p-4 flex flex-col md:flex-row md:items-center gap-3 shrink-0 shadow-sm z-10">
                <div class="flex items-center gap-3 w-full">
                    <!-- Mobile Back Button -->
                    <button (click)="selectedChapterId.set(null)" class="md:hidden w-8 h-8 flex items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 shrink-0">
                       <i class="fa-solid fa-chevron-left"></i>
                    </button>

                    <div class="flex-1 min-w-0">
                      <input type="text" 
                           [ngModel]="chapter.title"
                           (ngModelChange)="updateTitle($event)"
                           [readonly]="!canEdit()"
                           class="font-serif font-bold text-lg md:text-xl text-gray-800 dark:text-gray-100 bg-transparent border-b border-transparent focus:outline-none transition-colors px-1 w-full truncate read-only:cursor-default"
                           [class.hover:border-gray-300]="canEdit()"
                           [class.dark:hover:border-gray-600]="canEdit()"
                           [class.focus:border-indigo-500]="canEdit()"
                           placeholder="Chapter Title"
                      >
                    </div>
                    
                    <div class="text-[10px] text-gray-400 shrink-0 whitespace-nowrap">
                       <i class="fa-solid fa-pen-nib mr-1"></i> {{ wordCount() }} words
                    </div>
                </div>

                <!-- AI Tools Toolbar -->
                @if(canEdit()) {
                <div class="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scrollbar-hide">
                   <!-- Continue Story -->
                   <button (click)="askAI_Continue()" 
                           [disabled]="isAiThinking()"
                           class="flex-1 md:flex-none px-3 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-xs font-bold transition-colors border border-indigo-100 dark:border-indigo-800 flex items-center justify-center gap-2 whitespace-nowrap">
                     @if(isAiThinking() && aiAction() === 'continue') { <i class="fa-solid fa-spinner fa-spin"></i> } @else { <i class="fa-solid fa-pen-fancy"></i> }
                     <span>Continue</span>
                   </button>
                   
                   <!-- Ideas -->
                   <button (click)="askAI_Ideas()" 
                           [disabled]="isAiThinking()"
                           class="flex-1 md:flex-none px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-xs font-bold transition-colors border border-amber-100 dark:border-amber-800 flex items-center justify-center gap-2 whitespace-nowrap">
                     @if(isAiThinking() && aiAction() === 'idea') { <i class="fa-solid fa-spinner fa-spin"></i> } @else { <i class="fa-solid fa-lightbulb"></i> }
                     <span>Ideas</span>
                   </button>

                   <!-- Proofread -->
                   <button (click)="askAI_Proofread()" 
                           [disabled]="isAiThinking()"
                           class="flex-1 md:flex-none px-3 py-2 rounded-lg bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-bold transition-colors border border-teal-100 dark:border-teal-800 flex items-center justify-center gap-2 whitespace-nowrap">
                      @if(isAiThinking() && aiAction() === 'proofread') { <i class="fa-solid fa-spinner fa-spin"></i> } @else { <i class="fa-solid fa-wand-magic-sparkles"></i> }
                     <span>Fix</span>
                   </button>
                </div>
                }
             </div>

             <!-- Text Area -->
             <div class="flex-1 relative overflow-hidden group">
                <textarea 
                  class="w-full h-full p-4 md:p-12 resize-none bg-transparent outline-none text-gray-800 dark:text-gray-300 leading-loose text-base md:text-lg font-serif pb-32 read-only:cursor-text"
                  placeholder="Start writing your masterpiece..."
                  [ngModel]="chapter.content"
                  (ngModelChange)="updateContent($event)"
                  [readonly]="!canEdit()"
                  spellcheck="false"
                ></textarea>
                
                <!-- Saving Indicator -->
                <div class="absolute top-2 right-2 text-[10px] text-green-600 dark:text-green-400 bg-white/90 dark:bg-gray-800/90 px-2 py-1 rounded-md backdrop-blur pointer-events-none shadow-sm border border-green-100 dark:border-green-900 flex items-center gap-1 transition-opacity duration-500"
                     [class.opacity-100]="isSaving()"
                     [class.opacity-0]="!isSaving()">
                  <i class="fa-solid fa-rotate-right fa-spin"></i> Saving
                </div>
             </div>

          } @else {
             <div class="flex-1 flex flex-col items-center justify-center bg-gray-50 dark:bg-[#121212] text-gray-400 dark:text-gray-600 select-none p-6 text-center">
                <div class="w-20 h-20 bg-indigo-50 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6 shadow-sm">
                  <i class="fa-solid fa-feather-pointed text-3xl text-indigo-300 dark:text-indigo-700"></i>
                </div>
                <h3 class="text-lg font-bold text-gray-600 dark:text-gray-400 mb-2">Select a chapter</h3>
                <p class="text-sm text-gray-500 dark:text-gray-500">Tap on a chapter in the sidebar or create a new one.</p>
                <div class="md:hidden mt-6">
                   <button (click)="selectedChapterId.set(null)" class="text-indigo-600 font-bold text-sm">
                     Back to Volume List
                   </button>
                </div>
             </div>
          }
        </div>
      </div>
      
      <!-- === MODALS === -->

      <!-- 1. Volume Creation/Edit Modal -->
      @if (showVolumeModal()) {
        <div class="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4" (click)="showVolumeModal.set(false)">
           <div class="bg-white dark:bg-gray-900 w-full md:max-w-sm md:rounded-2xl rounded-t-2xl p-6 shadow-2xl animate-slide-up md:animate-scale-in" (click)="$event.stopPropagation()">
               <div class="md:hidden w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-6"></div>
               <h3 class="text-lg font-bold mb-4 dark:text-white">
                 {{ volumeModalMode() === 'create' ? 'New Volume' : 'Edit Volume' }}
               </h3>
               <input type="text" [(ngModel)]="modalInput" 
                      [placeholder]="volumeModalMode() === 'create' ? 'e.g. Volume 1: The Beginning' : 'Volume Title'" 
                      class="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none mb-6">
               <div class="flex gap-3">
                  <button (click)="showVolumeModal.set(false)" class="flex-1 py-3 rounded-xl text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 font-medium">Cancel</button>
                  <button (click)="confirmVolumeModal()" [disabled]="!modalInput" class="flex-1 py-3 rounded-xl bg-indigo-600 text-white font-medium shadow-lg shadow-indigo-500/30 disabled:opacity-50">
                    {{ volumeModalMode() === 'create' ? 'Create' : 'Save' }}
                  </button>
               </div>
           </div>
        </div>
      }

      <!-- 2. Chapter Creation Modal -->
      @if (showChapterModal()) {
        <div class="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4" (click)="showChapterModal.set(false)">
           <div class="bg-white dark:bg-gray-900 w-full md:max-w-sm md:rounded-2xl rounded-t-2xl p-6 shadow-2xl animate-slide-up md:animate-scale-in" (click)="$event.stopPropagation()">
               <div class="md:hidden w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-6"></div>
               <h3 class="text-lg font-bold mb-4 dark:text-white">New Chapter</h3>
               <input type="text" [(ngModel)]="modalInput" placeholder="e.g. Chapter 1" 
                      class="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none mb-6">
               <div class="flex gap-3">
                  <button (click)="showChapterModal.set(false)" class="flex-1 py-3 rounded-xl text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 font-medium">Cancel</button>
                  <button (click)="confirmAddChapter()" [disabled]="!modalInput" class="flex-1 py-3 rounded-xl bg-indigo-600 text-white font-medium shadow-lg shadow-indigo-500/30 disabled:opacity-50">Create</button>
               </div>
           </div>
        </div>
      }

      <!-- 3. Novel Settings Modal -->
      @if (showNovelSettings()) {
        <div class="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4" (click)="showNovelSettings.set(false)">
           <div class="bg-white dark:bg-gray-900 w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-6 shadow-2xl animate-slide-up md:animate-scale-in" (click)="$event.stopPropagation()">
               <div class="md:hidden w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-6"></div>
               <h3 class="text-xl font-bold mb-6 dark:text-white border-b border-gray-100 dark:border-gray-800 pb-2">Novel Settings</h3>
               
               <div class="space-y-4 mb-8">
                  <div>
                    <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Title</label>
                    <input type="text" [(ngModel)]="settingsTitle" 
                           class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none">
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Synopsis</label>
                    <textarea [(ngModel)]="settingsDesc" rows="3"
                           class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"></textarea>
                  </div>
               </div>
               
               <div class="flex flex-col gap-3">
                  <button (click)="saveNovelSettings()" class="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-500/30 active:scale-95 transition-all">
                    Save Changes
                  </button>
                  
                  @if(!showDeleteConfirm()) {
                    <button (click)="showDeleteConfirm.set(true)" class="w-full py-3 rounded-xl text-red-600 bg-red-50 dark:bg-red-900/20 font-bold border border-red-200 dark:border-red-900/50 mt-2">
                      Delete Novel
                    </button>
                  } @else {
                    <div class="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-100 dark:border-red-900/50 mt-2">
                       <p class="text-red-600 dark:text-red-300 font-bold text-sm text-center mb-3">Are you sure? This cannot be undone.</p>
                       <div class="flex gap-2">
                          <button (click)="showDeleteConfirm.set(false)" class="flex-1 py-2 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-medium rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">Cancel</button>
                          <button (click)="performDelete()" class="flex-1 py-2 bg-red-600 text-white font-bold rounded-lg shadow-md hover:bg-red-700">Yes, Delete</button>
                       </div>
                    </div>
                  }
                  
                  @if(!showDeleteConfirm()) {
                     <button (click)="showNovelSettings.set(false)" class="w-full py-2 text-gray-500 font-medium">Close</button>
                  }
               </div>
           </div>
        </div>
      }

      <!-- 4. DELETE CONFIRMATION MODAL -->
      @if (deleteTarget()) {
        <div class="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in" (click)="cancelDelete()">
           <div class="bg-white dark:bg-gray-900 w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-scale-in" (click)="$event.stopPropagation()">
              <div class="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 flex items-center justify-center mb-4 mx-auto">
                 <i class="fa-solid fa-triangle-exclamation text-xl"></i>
              </div>
              <h3 class="text-lg font-bold text-center text-gray-900 dark:text-white mb-2">
                Delete {{ deleteTarget()?.type === 'volume' ? 'Volume' : 'Chapter' }}?
              </h3>
              <p class="text-sm text-center text-gray-500 dark:text-gray-400 mb-6">
                @if(deleteTarget()?.type === 'volume') {
                  All chapters inside this volume will be permanently deleted.
                } @else {
                  This chapter and its content will be permanently deleted.
                }
              </p>
              <div class="flex gap-3">
                 <button (click)="cancelDelete()" class="flex-1 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium">Cancel</button>
                 <button (click)="confirmDelete()" class="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-bold shadow-lg shadow-red-500/30">Delete</button>
              </div>
           </div>
        </div>
      }

      <!-- AI Result Modal -->
      @if (aiResult()) {
        <div class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" (click)="aiResult.set(null)">
           <div class="bg-white dark:bg-gray-900 rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden animate-fade-in border border-gray-200 dark:border-gray-800" (click)="$event.stopPropagation()">
             <div class="p-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gradient-to-r from-purple-600 to-indigo-600 text-white shrink-0">
                <h3 class="font-bold flex items-center gap-2">
                  <i class="fa-solid fa-robot"></i> 
                  @if (aiAction() === 'continue') { AI Continuation } 
                  @else if (aiAction() === 'idea') { AI Ideas }
                  @else { AI Editor }
                </h3>
                <button (click)="aiResult.set(null)" class="hover:text-gray-200"><i class="fa-solid fa-times"></i></button>
             </div>
             <div class="p-6 overflow-y-auto whitespace-pre-line leading-loose text-gray-700 dark:text-gray-300 font-serif text-sm md:text-base">
               {{ aiResult() }}
             </div>
             <div class="p-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 flex justify-end gap-3 shrink-0">
               <button (click)="aiResult.set(null)" class="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg text-sm">Close</button>
               @if (aiAction() === 'continue' || aiAction() === 'idea') {
                 <button (click)="appendAiText()" class="px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg shadow-sm text-sm">Add to Story</button>
               } @else {
                  <button (click)="replaceAiText()" class="px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg shadow-sm text-sm">Replace Text</button>
               }
             </div>
           </div>
        </div>
      }

    } @else {
      <div class="flex flex-col items-center justify-center h-full p-10 text-center">
        <i class="fa-solid fa-circle-exclamation text-4xl text-red-500 mb-4"></i>
        <h2 class="text-xl font-bold dark:text-white">Novel not found</h2>
        <button (click)="back.emit()" class="mt-4 px-6 py-2 bg-gray-200 dark:bg-gray-800 rounded-lg font-medium">Back to Library</button>
      </div>
    }
  `,
  styles: [`
    textarea::-webkit-scrollbar { width: 8px; }
    textarea::-webkit-scrollbar-track { background: transparent; }
    textarea::-webkit-scrollbar-thumb { background-color: rgba(156, 163, 175, 0.5); border-radius: 4px; }
    
    .scrollbar-hide::-webkit-scrollbar {
        display: none;
    }
    .scrollbar-hide {
        -ms-overflow-style: none;
        scrollbar-width: none;
    }

    .animate-fade-in { animation: fadeIn 0.2s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
    
    .animate-scale-in { animation: scaleIn 0.2s ease-out; }
    @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }

    .animate-slide-up { animation: slideUp 0.3s ease-out; }
    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
  `]
})
export class NovelEditorComponent {
  dataService = inject(DataService);
  gemini = inject(GeminiService);
  
  novelId = input.required<string>();
  back = output<void>();

  selectedChapterId = signal<string | null>(null);
  activeVolumeId = signal<string | null>(null);
  
  // Modals state
  showVolumeModal = signal(false);
  volumeModalMode = signal<'create' | 'edit'>('create');
  editingVolumeId = signal<string | null>(null);

  showChapterModal = signal(false);
  showNovelSettings = signal(false);
  showDeleteConfirm = signal(false);
  
  // Inputs for modals
  modalInput = '';
  activeVolIdForChapter = '';
  settingsTitle = '';
  settingsDesc = '';

  // Delete Modal State
  deleteTarget = signal<{ type: 'volume' | 'chapter', novelId: string, volumeId: string, chapterId?: string } | null>(null);

  // AI State
  aiResult = signal<string | null>(null);
  aiAction = signal<'idea' | 'proofread' | 'continue' | null>(null);
  isAiThinking = signal(false);

  isSaving = signal(false);
  saveTimeout: any;

  // Detect mobile
  isDesktop = signal(window.innerWidth >= 768);

  constructor() {
    window.addEventListener('resize', () => {
       this.isDesktop.set(window.innerWidth >= 768);
    });
  }

  novel = computed(() => 
    this.dataService.novels().find(n => n.id === this.novelId())
  );

  // Check if the current user is the author of the novel
  canEdit = computed(() => {
    const n = this.novel();
    const u = this.dataService.currentUser();
    return n && u && n.authorId === u.id;
  });

  activeChapter = computed(() => {
    const n = this.novel();
    if (!n || !this.selectedChapterId()) return null;
    
    for (const v of n.volumes) {
      const c = v.chapters.find(ch => ch.id === this.selectedChapterId());
      if (c) return c;
    }
    return null;
  });

  wordCount = computed(() => {
    const text = this.activeChapter()?.content || '';
    if (!text.trim()) return 0;
    return text.trim().split(/\s+/).length;
  });

  // --- Modal Logic ---

  openAddVolumeModal() {
    this.volumeModalMode.set('create');
    this.modalInput = '';
    this.showVolumeModal.set(true);
  }

  openEditVolumeModal(vol: Volume) {
    this.volumeModalMode.set('edit');
    this.editingVolumeId.set(vol.id);
    this.modalInput = vol.title;
    this.showVolumeModal.set(true);
  }

  confirmVolumeModal() {
    if (!this.modalInput.trim()) return;
    
    if (this.volumeModalMode() === 'create') {
      this.dataService.addVolume(this.novelId(), this.modalInput.trim());
    } else {
      if (this.editingVolumeId()) {
        this.dataService.updateVolume(this.novelId(), this.editingVolumeId()!, this.modalInput.trim());
      }
    }
    this.showVolumeModal.set(false);
  }

  openAddChapterModal(volId: string) {
    this.activeVolIdForChapter = volId;
    this.modalInput = '';
    this.showChapterModal.set(true);
  }

  confirmAddChapter() {
    if (!this.modalInput.trim() || !this.activeVolIdForChapter) return;
    this.dataService.addChapter(this.novelId(), this.activeVolIdForChapter, this.modalInput.trim());
    this.showChapterModal.set(false);
  }

  openNovelSettings(novel: Novel) {
    this.settingsTitle = novel.title;
    this.settingsDesc = novel.description;
    this.showDeleteConfirm.set(false);
    this.showNovelSettings.set(true);
  }

  saveNovelSettings() {
    const n = this.novel();
    if(n) {
      this.dataService.updateNovel({
        ...n,
        title: this.settingsTitle,
        description: this.settingsDesc,
        lastUpdated: Date.now()
      });
    }
    this.showNovelSettings.set(false);
  }

  performDelete() {
    const id = this.novelId();
    this.showNovelSettings.set(false);
    this.back.emit();
    // Delay to allow view transition before data removal
    setTimeout(() => {
        this.dataService.deleteNovel(id);
    }, 100);
  }

  // --- End Modal Logic ---

  toggleVolume(vol: Volume) {
    const n = this.novel();
    if(!n) return;
    
    const updatedVol = {...vol, isExpanded: !vol.isExpanded};
    const updatedVolumes = n.volumes.map(v => v.id === vol.id ? updatedVol : v);
    this.dataService.updateNovel({...n, volumes: updatedVolumes});
  }

  promptDeleteVolume(nId: string, vId: string) {
    this.deleteTarget.set({ type: 'volume', novelId: nId, volumeId: vId });
  }

  promptDeleteChapter(nId: string, vId: string, cId: string) {
    this.deleteTarget.set({ type: 'chapter', novelId: nId, volumeId: vId, chapterId: cId });
  }

  confirmDelete() {
    const target = this.deleteTarget();
    if (!target) return;

    if (target.type === 'volume') {
       this.dataService.deleteVolume(target.novelId, target.volumeId);
    } else if (target.type === 'chapter' && target.chapterId) {
       if (this.selectedChapterId() === target.chapterId) {
         this.selectedChapterId.set(null);
       }
       this.dataService.deleteChapter(target.novelId, target.volumeId, target.chapterId);
    }
    this.deleteTarget.set(null);
  }

  cancelDelete() {
    this.deleteTarget.set(null);
  }

  selectChapter(vId: string, chap: Chapter) {
    this.activeVolumeId.set(vId);
    this.selectedChapterId.set(chap.id);
  }

  updateContent(text: string) {
    if (!this.canEdit()) return; // Protect content
    
    const n = this.novel();
    const cId = this.selectedChapterId();
    const vId = this.activeVolumeId();
    if (n && cId && vId) {
       this.dataService.updateChapterContent(n.id, vId, cId, text);
       
       this.isSaving.set(true);
       clearTimeout(this.saveTimeout);
       this.saveTimeout = setTimeout(() => this.isSaving.set(false), 1000);
    }
  }

  updateTitle(newTitle: string) {
    if (!this.canEdit()) return; // Protect title

    const n = this.novel();
    const cId = this.selectedChapterId();
    const vId = this.activeVolumeId();
    
    if (n && cId && vId) {
      const updatedVolumes = n.volumes.map(v => {
        if (v.id === vId) {
          return {
            ...v,
            chapters: v.chapters.map(c => c.id === cId ? { ...c, title: newTitle } : c)
          };
        }
        return v;
      });
      this.dataService.updateNovel({ ...n, volumes: updatedVolumes });
    }
  }

  // --- AI Logic ---

  async askAI_Ideas() {
    const context = this.activeChapter()?.content || '';
    this.aiAction.set('idea');
    this.isAiThinking.set(true);
    const result = await this.gemini.generateIdeas(context);
    this.aiResult.set(result);
    this.isAiThinking.set(false);
  }

  async askAI_Proofread() {
    const context = this.activeChapter()?.content;
    if (!context || context.length < 5) {
      alert('Write something first to proofread!');
      return;
    }
    
    this.aiAction.set('proofread');
    this.isAiThinking.set(true);
    const result = await this.gemini.proofread(context);
    this.aiResult.set(result);
    this.isAiThinking.set(false);
  }

  async askAI_Continue() {
    const context = this.activeChapter()?.content || '';
    this.aiAction.set('continue');
    this.isAiThinking.set(true);
    const result = await this.gemini.continueStory(context);
    this.aiResult.set(result);
    this.isAiThinking.set(false);
  }

  appendAiText() {
    const text = this.aiResult();
    const current = this.activeChapter()?.content || '';
    if (text) {
      this.updateContent(current + '\n' + text);
      this.aiResult.set(null);
    }
  }

  replaceAiText() {
    const text = this.aiResult();
    if (text) {
      this.updateContent(text);
      this.aiResult.set(null);
    }
  }
}
