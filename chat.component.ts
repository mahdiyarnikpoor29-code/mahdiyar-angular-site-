import { Component, inject, signal, ViewChild, ElementRef, AfterViewChecked, effect, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService, ChatMessage, Attachment, User } from '../services/data.service';
import { ProfileComponent } from './profile.component';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, ProfileComponent],
  template: `
    <div class="flex flex-col h-full bg-white dark:bg-[#0b141a] md:rounded-2xl md:shadow-xl md:border md:border-gray-200 md:dark:border-gray-800 overflow-hidden relative group/chat-container">
      
      <!-- Desktop Sidebar (Hidden on mobile) -->
      <div class="hidden md:flex absolute left-0 top-0 bottom-0 w-80 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 z-20">
         <div class="flex-1 p-4">
             <div class="font-bold text-lg mb-4 dark:text-white">Active Chat</div>
             @if(dataService.chatPartner(); as partner) {
              <div (click)="showPartnerProfile.set(true)" class="flex items-center gap-3 p-3 bg-indigo-50 dark:bg-gray-800 rounded-xl border border-indigo-100 dark:border-gray-700 cursor-pointer hover:bg-indigo-100 dark:hover:bg-gray-700 transition-colors">
                 <div class="w-10 h-10 rounded-full overflow-hidden {{partner.avatarBase64 ? '' : partner.avatarColor}} flex items-center justify-center text-white font-bold shrink-0">
                   @if(partner.avatarBase64) {
                     <img [src]="partner.avatarBase64" class="w-full h-full object-cover">
                   } @else {
                     {{ partner.name.charAt(0) }}
                   }
                 </div>
                 <div>
                   <h3 class="font-bold text-gray-900 dark:text-gray-100 text-sm">{{ partner.name }}</h3>
                   <span class="text-xs font-medium" [class.text-green-600]="isOnline(partner)" [class.text-gray-400]="!isOnline(partner)">
                     {{ isOnline(partner) ? 'Online' : 'Last seen ' + (partner.lastSeen | date:'shortTime') }}
                   </span>
                 </div>
              </div>
             }
         </div>
      </div>

      <!-- Main Chat Area -->
      <div class="flex-1 flex flex-col h-full relative md:ml-80">
        
        <!-- Chat Header -->
        <div class="px-4 py-3 bg-white/95 dark:bg-[#202c33]/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800 flex items-center justify-between z-10 shrink-0 shadow-sm">
          <div class="flex items-center gap-3 cursor-pointer group/header" (click)="showPartnerProfile.set(true)">
             @if(dataService.chatPartner(); as partner) {
                <div class="w-10 h-10 rounded-full overflow-hidden {{partner.avatarBase64 ? '' : partner.avatarColor}} flex items-center justify-center text-white font-bold text-sm shadow-sm ring-2 ring-white dark:ring-[#202c33] group-hover/header:opacity-90 transition-opacity">
                   @if(partner.avatarBase64) {
                     <img [src]="partner.avatarBase64" class="w-full h-full object-cover">
                   } @else {
                     {{ partner.name.charAt(0) }}
                   }
                </div>
                <div class="flex flex-col">
                    <h2 class="font-bold text-gray-800 dark:text-white leading-tight text-base group-hover/header:underline decoration-gray-400">{{ partner.name }}</h2>
                    <span class="text-xs font-medium flex items-center gap-1 transition-colors" [class.text-green-600]="isOnline(partner)" [class.text-gray-500]="!isOnline(partner)">
                      @if(isOnline(partner)) {
                        <div class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div> Online
                      } @else {
                        Last seen {{ partner.lastSeen | date:'shortTime' }}
                      }
                    </span>
                </div>
             }
          </div>
          <button class="w-8 h-8 flex items-center justify-center rounded-full active:bg-gray-100 dark:active:bg-gray-700 text-gray-500">
             <i class="fa-solid fa-ellipsis-vertical"></i>
          </button>
        </div>

        <!-- Messages Area -->
        <div class="flex-1 relative bg-[#efe7dd] dark:bg-[#0b141a] overflow-hidden">
          <div class="absolute inset-0 opacity-10 dark:opacity-[0.05] pointer-events-none bg-repeat" 
               style="background-image: url('https://www.transparenttextures.com/patterns/cubes.png'); background-size: 200px;"></div>

          <div #scrollContainer class="absolute inset-0 overflow-y-auto px-3 py-4 md:p-6 space-y-2 scroll-smooth">
             @for (msg of dataService.chatMessages(); track msg.id) {
                
                <div class="flex flex-col w-full group/msg relative" 
                     [class.items-end]="isMe(msg)" 
                     [class.items-start]="!isMe(msg)">
                   
                   <!-- Bubble -->
                   <div class="relative max-w-[85%] md:max-w-[70%] min-w-[100px] rounded-lg shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] text-[15px] md:text-base leading-snug overflow-hidden"
                        [class.bg-[#d9fdd3]]="isMe(msg)"
                        [class.dark:bg-[#005c4b]]="isMe(msg)"
                        [class.rounded-tr-none]="isMe(msg)"
                        [class.bg-white]="!isMe(msg)"
                        [class.dark:bg-[#202c33]]="!isMe(msg)"
                        [class.rounded-tl-none]="!isMe(msg)">
                     
                     <!-- Render Attachments -->
                     @if (msg.attachments && msg.attachments.length > 0) {
                        <div class="p-1 pb-0 flex flex-col gap-1">
                          @for (att of msg.attachments; track $index) {
                             @if (att.type === 'image') {
                               <img [src]="att.data" 
                                    (click)="viewImage(att.data)"
                                    class="w-full h-auto rounded-lg max-h-64 object-cover border border-black/5 cursor-pointer hover:opacity-95 transition-opacity" 
                                    loading="lazy" 
                                    alt="Image">
                             } @else {
                               <div class="flex items-center gap-3 p-3 bg-black/5 dark:bg-white/10 rounded-lg">
                                  <div class="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center text-white shrink-0">
                                    <i class="fa-solid fa-file-lines text-lg"></i>
                                  </div>
                                  <div class="flex-1 min-w-0">
                                     <div class="text-sm font-bold truncate dark:text-gray-200">{{ att.name }}</div>
                                     <div class="text-[10px] text-gray-500 dark:text-gray-400">File</div>
                                  </div>
                                  <a [href]="att.data" [download]="att.name" class="w-8 h-8 flex items-center justify-center rounded-full bg-white dark:bg-gray-800 shadow-sm text-indigo-600">
                                    <i class="fa-solid fa-download"></i>
                                  </a>
                               </div>
                             }
                          }
                        </div>
                     }

                     <!-- Text Content -->
                     <div class="px-3 pt-2 pb-5 whitespace-pre-wrap break-words text-gray-900 dark:text-gray-100">{{ msg.text }}</div>
                     
                     <!-- Meta -->
                     <div class="absolute bottom-1 right-2 flex items-center gap-1 select-none pointer-events-none">
                        @if(msg.isEdited) {
                          <span class="text-[9px] text-gray-500 dark:text-gray-400 italic mr-1">edited</span>
                        }
                        <span class="text-[10px] text-gray-500 dark:text-gray-400/80">
                          {{ msg.timestamp | date:'HH:mm' }}
                        </span>
                        @if(isMe(msg)) {
                          @if(msg.read) {
                             <i class="fa-solid fa-check-double text-[10px] text-blue-500"></i>
                          } @else {
                             <i class="fa-solid fa-check text-[10px] text-gray-400"></i>
                          }
                        }
                     </div>

                     <!-- Message Menu Button (3 dots) - Visible on hover or active on mobile -->
                     @if(isMe(msg)) {
                       <button (click)="$event.stopPropagation(); toggleMenu(msg.id)"
                               class="absolute top-0 right-0 p-1.5 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 opacity-0 group-hover/msg:opacity-100 transition-opacity bg-gradient-to-l from-inherit">
                         <i class="fa-solid fa-chevron-down text-xs"></i>
                       </button>
                     }
                   </div>

                   <!-- Dropdown Menu for Message -->
                   @if (activeMenuId() === msg.id) {
                     <div class="absolute z-30 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-100 dark:border-gray-700 py-1 min-w-[120px] animate-fade-in origin-top-right top-8 right-0"
                          (click)="$event.stopPropagation()">
                        <button (click)="startEdit(msg)" class="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 dark:text-gray-200">
                           <i class="fa-solid fa-pen text-xs text-blue-500"></i> Edit
                        </button>
                        <button (click)="deleteMessage(msg.id)" class="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 text-red-500">
                           <i class="fa-solid fa-trash text-xs"></i> Delete
                        </button>
                     </div>
                     <!-- Backdrop to close menu -->
                     <div class="fixed inset-0 z-20" (click)="activeMenuId.set(null)"></div>
                   }
                </div>
             }
             
             @if (dataService.chatMessages().length === 0) {
                <div class="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-600 select-none px-10 text-center">
                   <div class="bg-indigo-50 dark:bg-gray-800 rounded-full p-6 mb-4">
                      <i class="fa-solid fa-comments text-4xl text-indigo-300 dark:text-gray-600"></i>
                   </div>
                   <p class="text-base font-medium text-gray-600 dark:text-gray-400">No messages yet</p>
                </div>
             }
             <div class="h-2"></div>
          </div>
        </div>

        <!-- Attachment Preview -->
        @if (pendingAttachment()) {
           <div class="px-4 py-2 bg-gray-50 dark:bg-[#1f2c34] border-t border-gray-200 dark:border-gray-700 flex items-center gap-3 animate-fade-in">
              <div class="relative">
                 @if(pendingAttachment()!.type === 'image') {
                    <img [src]="pendingAttachment()!.data" class="w-12 h-12 object-cover rounded-md border border-gray-300 dark:border-gray-600">
                 } @else {
                    <div class="w-12 h-12 bg-indigo-100 dark:bg-gray-700 rounded-md flex items-center justify-center text-indigo-500">
                       <i class="fa-solid fa-file"></i>
                    </div>
                 }
                 <button (click)="pendingAttachment.set(null)" class="absolute -top-1 -right-1 w-4 h-4 bg-gray-500 rounded-full text-white text-[10px] flex items-center justify-center hover:bg-red-500">
                    <i class="fa-solid fa-times"></i>
                 </button>
              </div>
              <div class="flex-1 text-sm truncate dark:text-gray-300">
                 {{ pendingAttachment()!.name }}
              </div>
           </div>
        }

        <!-- Editing Banner -->
        @if (editingMessageId()) {
          <div class="px-4 py-2 bg-blue-50 dark:bg-[#1f2c34] border-t border-blue-100 dark:border-gray-700 flex justify-between items-center animate-fade-in">
             <div class="flex flex-col">
                <span class="text-xs font-bold text-blue-600 dark:text-blue-400">Editing Message</span>
                <span class="text-xs text-gray-500 truncate max-w-[200px]">{{ editingMessageOriginalText }}</span>
             </div>
             <button (click)="cancelEdit()" class="text-gray-400 hover:text-gray-600">
                <i class="fa-solid fa-times"></i>
             </button>
          </div>
        }

        <!-- Input Area -->
        <div class="p-2 md:p-3 bg-gray-50 dark:bg-[#202c33] border-t border-gray-200 dark:border-gray-700 flex items-end gap-2 shrink-0 z-20 safe-area-bottom">
           
           <!-- Attach Button -->
           <div class="relative">
              <button (click)="showAttachMenu.set(!showAttachMenu())" class="w-10 h-10 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center justify-center transition-colors">
                 <i class="fa-solid fa-plus text-lg"></i>
              </button>
              
              <!-- Attach Menu -->
              @if(showAttachMenu()) {
                 <div class="absolute bottom-12 left-0 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 p-2 flex flex-col gap-1 min-w-[140px] animate-fade-in z-50">
                    <button (click)="triggerFileInput('image')" class="flex items-center gap-3 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-sm dark:text-gray-200">
                       <i class="fa-solid fa-image text-purple-500"></i> Photos
                    </button>
                    <button (click)="triggerFileInput('file')" class="flex items-center gap-3 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-sm dark:text-gray-200">
                       <i class="fa-solid fa-file-lines text-indigo-500"></i> Document
                    </button>
                 </div>
                 <div class="fixed inset-0 z-40" (click)="showAttachMenu.set(false)"></div>
              }
           </div>

           <!-- Hidden Inputs -->
           <input type="file" #imageInput accept="image/*" class="hidden" (change)="handleFileSelect($event, 'image')">
           <input type="file" #fileInput class="hidden" (change)="handleFileSelect($event, 'file')">

           <!-- Text Input -->
           <div class="flex-1 bg-white dark:bg-[#2a3942] rounded-2xl border border-gray-300 dark:border-gray-600 focus-within:border-indigo-500 dark:focus-within:border-indigo-500 flex items-center px-4 py-1.5 shadow-sm transition-colors">
             <textarea 
                #messageInput
                [(ngModel)]="newMessage" 
                (keydown.enter)="onEnter($event)"
                [placeholder]="editingMessageId() ? 'Edit your message...' : 'Message'" 
                rows="1"
                class="w-full bg-transparent border-none outline-none resize-none text-gray-900 dark:text-gray-100 text-base py-2 max-h-32 placeholder-gray-400 dark:placeholder-gray-500"
                style="min-height: 40px;"
             ></textarea>
           </div>

           <!-- Send Button -->
           <button (click)="handleSend()" 
                   [disabled]="!newMessage.trim() && !pendingAttachment()"
                   class="shrink-0 w-12 h-12 rounded-full shadow-md flex items-center justify-center transition-all duration-200"
                   [class.bg-indigo-600]="!!newMessage.trim() || !!pendingAttachment()"
                   [class.active:bg-indigo-700]="!!newMessage.trim() || !!pendingAttachment()"
                   [class.text-white]="!!newMessage.trim() || !!pendingAttachment()"
                   [class.active:scale-95]="!!newMessage.trim() || !!pendingAttachment()"
                   [class.bg-gray-300]="!newMessage.trim() && !pendingAttachment()"
                   [class.dark:bg-gray-700]="!newMessage.trim() && !pendingAttachment()"
                   [class.text-gray-500]="!newMessage.trim() && !pendingAttachment()">
             @if(editingMessageId()) {
                <i class="fa-solid fa-check text-lg"></i>
             } @else {
                <i class="fa-solid fa-paper-plane text-lg translate-x-[-1px] translate-y-[1px]"></i>
             }
           </button>
        </div>
      </div>

      <!-- Partner Profile Modal -->
      @if(showPartnerProfile() && dataService.chatPartner()) {
        <app-profile [targetUser]="dataService.chatPartner()" (close)="showPartnerProfile.set(false)"></app-profile>
      }

      <!-- Image Viewer Modal (Lightbox) -->
      @if(viewingImage()) {
        <div class="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-0 md:p-4 animate-fade-in" 
             (click)="viewingImage.set(null)">
           
           <!-- Close Button -->
           <button class="absolute top-4 right-4 w-10 h-10 bg-black/50 text-white rounded-full flex items-center justify-center hover:bg-white/20 transition-colors z-50">
             <i class="fa-solid fa-times text-xl"></i>
           </button>

           <!-- Image -->
           <img [src]="viewingImage()" 
                class="max-w-full max-h-[100dvh] md:max-h-[90vh] object-contain shadow-2xl animate-scale-in" 
                (click)="$event.stopPropagation()">
                
           <!-- Download Button -->
           <a [href]="viewingImage()" download="image.png" (click)="$event.stopPropagation()"
              class="absolute bottom-6 right-6 w-12 h-12 bg-white text-gray-900 rounded-full flex items-center justify-center shadow-lg hover:bg-gray-200 transition-colors z-50">
              <i class="fa-solid fa-download text-lg"></i>
           </a>
        </div>
      }
    </div>
  `,
  styles: [`
    .animate-fade-in { animation: fadeIn 0.2s ease-out; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    
    .animate-scale-in { animation: scaleIn 0.2s ease-out; }
    @keyframes scaleIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  `]
})
export class ChatComponent implements AfterViewChecked {
  dataService = inject(DataService);
  newMessage = '';
  
  // UI State
  showAttachMenu = signal(false);
  activeMenuId = signal<string | null>(null);
  showPartnerProfile = signal(false);
  
  // Edit State
  editingMessageId = signal<string | null>(null);
  editingMessageOriginalText = '';

  // Attachment State
  pendingAttachment = signal<Attachment | null>(null);
  
  // Lightbox State
  viewingImage = signal<string | null>(null);

  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;
  @ViewChild('messageInput') private messageInput!: ElementRef;
  @ViewChild('imageInput') imageInput!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef;

  constructor() {
    effect(() => {
      // Whenever chat partner or messages change, mark unread as read if I am viewing
      const partner = this.dataService.chatPartner();
      if (partner) {
        // Delay slightly to prevent ExpressionChangedAfterItHasBeenCheckedError
        setTimeout(() => this.dataService.markChatAsRead(partner.id), 100);
      }
      
      this.dataService.chatMessages(); 
      if (!this.editingMessageId()) {
         setTimeout(() => this.scrollToBottom(), 100);
      }
    });
  }

  isOnline(user: User): boolean {
    if (!user.lastSeen) return false;
    // Considered online if active in last 2 minutes (120000 ms)
    return (Date.now() - user.lastSeen) < 120000;
  }

  isMe(msg: ChatMessage): boolean {
    return msg.senderId === this.dataService.currentUser()?.id;
  }

  ngAfterViewChecked() {}

  scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch(err) { }
  }

  handleSend() {
    if (this.editingMessageId()) {
      if (!this.newMessage.trim()) return;
      this.dataService.editMessage(this.editingMessageId()!, this.newMessage.trim());
      this.cancelEdit();
    } else {
      if (!this.newMessage.trim() && !this.pendingAttachment()) return;
      
      const attachments = this.pendingAttachment() ? [this.pendingAttachment()!] : [];
      this.dataService.sendMessage(this.newMessage.trim(), attachments);
      
      this.newMessage = '';
      this.pendingAttachment.set(null);
    }

    if(this.messageInput) {
       this.messageInput.nativeElement.focus();
    }
  }

  toggleMenu(id: string) {
    this.activeMenuId.update(current => current === id ? null : id);
  }

  deleteMessage(id: string) {
    this.activeMenuId.set(null);
    this.dataService.deleteMessage(id);
  }

  startEdit(msg: ChatMessage) {
    this.activeMenuId.set(null);
    this.editingMessageId.set(msg.id);
    this.editingMessageOriginalText = msg.text;
    this.newMessage = msg.text;
    if (this.messageInput) setTimeout(() => this.messageInput.nativeElement.focus(), 100);
  }

  cancelEdit() {
    this.editingMessageId.set(null);
    this.newMessage = '';
    this.editingMessageOriginalText = '';
  }

  triggerFileInput(type: 'image' | 'file') {
    this.showAttachMenu.set(false);
    if (type === 'image') this.imageInput.nativeElement.click();
    else this.fileInput.nativeElement.click();
  }

  handleFileSelect(event: Event, type: 'image' | 'file') {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      if (file.size > 3 * 1024 * 1024) {
        alert('File is too large (Max 3MB for this demo)');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const attachment: Attachment = {
          type,
          name: file.name,
          mimeType: file.type,
          data: e.target.result
        };
        this.pendingAttachment.set(attachment);
        input.value = '';
      };
      reader.readAsDataURL(file);
    }
  }

  onEnter(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      this.handleSend();
    }
  }

  viewImage(data: string) {
    this.viewingImage.set(data);
  }
}
