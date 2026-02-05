
import { Injectable, signal, computed, effect } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy 
} from 'firebase/firestore';

// --- Configuration ---
const firebaseConfig = {
  apiKey: "AIzaSyCub5Vhadg74ROOHmxVJ0So_lk3dN2GfvQ",
  authDomain: "novel-mate-app-13bb0.firebaseapp.com",
  projectId: "novel-mate-app-13bb0",
  storageBucket: "novel-mate-app-13bb0.firebasestorage.app",
  messagingSenderId: "221927096355",
  appId: "1:221927096355:web:66ee2773d4438767f87196"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// --- Interfaces ---
export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; 
  avatarColor: string;
  avatarBase64?: string;
  bio?: string;
  lastSeen?: number; 
}

export interface Attachment {
  type: 'image' | 'file';
  name: string;
  data: string;
  mimeType: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
  isEdited?: boolean;
  read?: boolean; 
  attachments?: Attachment[];
}

export interface Chapter {
  id: string;
  title: string;
  content: string;
}

export interface Volume {
  id: string;
  title: string;
  chapters: Chapter[];
  isExpanded?: boolean;
}

export interface Novel {
  id: string;
  title: string;
  description: string;
  authorId: string;
  status: 'draft' | 'published';
  coverColor: string;
  volumes: Volume[];
  lastUpdated: number;
}

@Injectable({
  providedIn: 'root'
})
export class DataService {
  // Signals
  users = signal<User[]>([]);
  currentUser = signal<User | null>(null);
  
  novels = signal<Novel[]>([]);
  chatMessages = signal<ChatMessage[]>([]);
  darkMode = signal<boolean>(false);

  chatPartner = computed(() => {
    const current = this.currentUser();
    if (!current) return null;
    return this.users().find(u => u.id !== current.id);
  });

  constructor() {
    this.initRealtimeData();
    this.restoreSession();
    this.initTheme();
    
    // Heartbeat: Update 'lastSeen' every 30 seconds if logged in
    setInterval(() => {
      const me = this.currentUser();
      if (me) {
        this.updateProfile(me.id, { lastSeen: Date.now() });
      }
    }, 30000);
  }

  // --- Theme Logic ---
  private initTheme() {
    // 1. Check Local Storage
    const savedTheme = localStorage.getItem('novel_mate_theme');
    
    // 2. Check System Preference if no local storage
    const systemPrefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
      this.darkMode.set(true);
    } else {
      this.darkMode.set(false);
    }

    // 3. Setup Effect to react to changes and persist them
    effect(() => {
      const isDark = this.darkMode();
      if (isDark) {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
        localStorage.setItem('novel_mate_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
        localStorage.setItem('novel_mate_theme', 'light');
      }
    });
  }

  toggleDarkMode() {
    this.darkMode.update(v => !v);
  }

  // --- Real-time Firestore Sync ---
  private initRealtimeData() {
    // 1. Sync Users
    onSnapshot(collection(db, 'users'), (snapshot) => {
      const usersList: User[] = [];
      snapshot.forEach(doc => usersList.push(doc.data() as User));
      this.users.set(usersList);
      
      // Ensure both specific users exist individually
      this.ensureUserExists('u1', 'Mahdiyar', 'mahdiyar@app.com', 'bg-indigo-600', usersList);
      this.ensureUserExists('u2', 'Mohammad Saleh', 'saleh@app.com', 'bg-emerald-600', usersList);

      // Keep currentUser signal fresh with latest data from DB
      if (this.currentUser()) {
        const freshMe = usersList.find(u => u.id === this.currentUser()!.id);
        if (freshMe) this.currentUser.set(freshMe);
      }
    }, (error: unknown) => {
       this.logError("Firestore Error (Users)", error);
       this.handleDbError(error);
    });

    // 2. Sync Novels
    onSnapshot(collection(db, 'novels'), (snapshot) => {
      const novelsList: Novel[] = [];
      snapshot.forEach(doc => novelsList.push(doc.data() as Novel));
      // Sort by newest update
      novelsList.sort((a, b) => b.lastUpdated - a.lastUpdated);
      this.novels.set(novelsList);
    }, (error: unknown) => this.logError("Firestore Error (Novels)", error));

    // 3. Sync Chat
    const q = query(collection(db, 'chats'), orderBy('timestamp', 'asc'));
    onSnapshot(q, (snapshot) => {
      const msgs: ChatMessage[] = [];
      snapshot.forEach(doc => msgs.push(doc.data() as ChatMessage));
      this.chatMessages.set(msgs);
    }, (error: unknown) => this.logError("Firestore Error (Chats)", error));
  }

  // Helper to safely log errors without circular JSON issues
  private logError(context: string, error: unknown) {
    let msg = 'Unknown Error';
    try {
      if (typeof error === 'string') {
        msg = error;
      } else if (error instanceof Error) {
        msg = error.message;
      } else if (error && typeof error === 'object') {
         // Strictly extract known properties without implicit string conversion of the object itself
         const e = error as any;
         msg = e.message || e.code || 'Object Error (hidden details)';
      } else {
         msg = String(error);
      }
    } catch (e) {
      msg = 'Error parsing error object';
    }
    // Only pass strings to console.error
    console.error(`[${context}] ${msg}`);
  }

  private hasAlerted = false;
  private handleDbError(error: any) {
    if (this.hasAlerted) return;
    if (error?.code === 'permission-denied' || error?.message?.includes('permission') || error?.code === 'failed-precondition') {
      this.hasAlerted = true;
      alert(`⚠️ اتصال به دیتابیس برقرار نشد!
      
لطفا مطمئن شوید که در کنسول Firebase:
۱. از منوی Build گزینه Firestore Database را انتخاب کرده‌اید.
۲. دیتابیس را ساخته‌اید (Create Database).
۳. گزینه "Start in Test Mode" را انتخاب کرده‌اید.`);
    }
  }

  private async ensureUserExists(id: string, name: string, email: string, color: string, currentList: User[]) {
    const exists = currentList.some(u => u.id === id);
    if (!exists) {
      const newUser: User = { 
        id, 
        name, 
        email, 
        password: '123456', 
        avatarColor: color,
        bio: 'Writer',
        lastSeen: Date.now()
      };
      try {
        await setDoc(doc(db, 'users', id), newUser);
      } catch (e: unknown) {
        this.logError(`Error creating user ${name}`, e);
      }
    }
  }

  private restoreSession() {
    const savedId = localStorage.getItem('novel_mate_session_uid');
    if (savedId) {
      const checkInterval = setInterval(() => {
        if (this.users().length > 0) {
           const user = this.users().find(u => u.id === savedId);
           if (user) {
             this.currentUser.set(user);
             this.updateProfile(user.id, { lastSeen: Date.now() });
           }
           clearInterval(checkInterval);
        }
      }, 500);
    }
  }

  // --- Auth Logic ---
  login(email: string, passwordInput: string): boolean {
    const user = this.users().find(u => u.email.toLowerCase() === email.toLowerCase());
    if (user) {
      const actualPass = user.password || '123456'; 
      if (actualPass === passwordInput) {
        this.currentUser.set(user);
        this.updateProfile(user.id, { lastSeen: Date.now() });
        localStorage.setItem('novel_mate_session_uid', user.id);
        return true;
      }
    }
    return false;
  }

  logout() {
    const me = this.currentUser();
    if (me) {
      this.updateProfile(me.id, { lastSeen: Date.now() });
    }
    this.currentUser.set(null);
    localStorage.removeItem('novel_mate_session_uid');
  }

  changePassword(oldPass: string, newPass: string): boolean {
    const me = this.currentUser();
    if (!me) return false;
    const currentPass = me.password || '123456';
    if (currentPass !== oldPass) return false;
    this.updateProfile(me.id, { password: newPass });
    return true;
  }

  async updateProfile(userId: string, updates: Partial<User>) {
    try {
      await updateDoc(doc(db, 'users', userId), updates);
    } catch (e: unknown) {
      this.logError('Error updating profile', e);
    }
  }

  getUser(userId: string): User | undefined {
    return this.users().find(u => u.id === userId);
  }

  // --- Chat Logic ---
  async sendMessage(text: string, attachments: Attachment[] = []) {
    if (!this.currentUser()) return;
    const msgId = crypto.randomUUID();
    const msg: ChatMessage = {
      id: msgId,
      senderId: this.currentUser()!.id,
      text,
      attachments,
      timestamp: Date.now(),
      read: false
    };
    await setDoc(doc(db, 'chats', msgId), msg);
  }

  async markChatAsRead(partnerId: string) {
    const unreadMsgs = this.chatMessages().filter(m => m.senderId === partnerId && !m.read);
    unreadMsgs.forEach(m => {
      updateDoc(doc(db, 'chats', m.id), { read: true });
    });
  }

  async editMessage(msgId: string, newText: string) {
    await updateDoc(doc(db, 'chats', msgId), { text: newText, isEdited: true });
  }

  async deleteMessage(msgId: string) {
    await deleteDoc(doc(db, 'chats', msgId));
  }

  // --- Novel Logic ---
  addNovel(title: string, description: string) {
    if (!this.currentUser()) return '';
    const newId = crypto.randomUUID();
    const newNovel: Novel = {
      id: newId,
      title,
      description,
      authorId: this.currentUser()!.id,
      status: 'draft',
      coverColor: this.getRandomColor(),
      volumes: [],
      lastUpdated: Date.now()
    };
    setDoc(doc(db, 'novels', newId), newNovel);
    return newId;
  }

  togglePublishStatus(novelId: string) {
    const novel = this.novels().find(n => n.id === novelId);
    if (!novel) return;
    updateDoc(doc(db, 'novels', novelId), {
      status: novel.status === 'draft' ? 'published' : 'draft',
      lastUpdated: Date.now()
    });
  }

  async updateNovel(updated: Novel) {
    await setDoc(doc(db, 'novels', updated.id), updated);
  }

  async deleteNovel(id: string) {
    await deleteDoc(doc(db, 'novels', id));
  }

  // --- Volume/Chapter Helpers ---
  addVolume(novelId: string, title: string) {
    const novel = this.novels().find(n => n.id === novelId);
    if (!novel) return;
    const newVol: Volume = {
      id: crypto.randomUUID(),
      title,
      chapters: [],
      isExpanded: true
    };
    const updatedNovel = { ...novel, volumes: [...novel.volumes, newVol], lastUpdated: Date.now() };
    this.updateNovel(updatedNovel);
  }

  updateVolume(novelId: string, volumeId: string, newTitle: string) {
    const novel = this.novels().find(n => n.id === novelId);
    if (!novel) return;
    const updatedVolumes = novel.volumes.map(v => 
      v.id === volumeId ? { ...v, title: newTitle } : v
    );
    this.updateNovel({ ...novel, volumes: updatedVolumes, lastUpdated: Date.now() });
  }

  deleteVolume(novelId: string, volumeId: string) {
    const novel = this.novels().find(n => n.id === novelId);
    if (!novel) return;
    const updatedNovel = { 
      ...novel, 
      volumes: novel.volumes.filter(v => v.id !== volumeId),
      lastUpdated: Date.now()
    };
    this.updateNovel(updatedNovel);
  }

  addChapter(novelId: string, volumeId: string, title: string) {
    const novel = this.novels().find(n => n.id === novelId);
    if (!novel) return;
    const newChap: Chapter = {
      id: crypto.randomUUID(),
      title,
      content: ''
    };
    const updatedVolumes = novel.volumes.map(v => {
      if (v.id === volumeId) {
        return { ...v, chapters: [...v.chapters, newChap], isExpanded: true };
      }
      return v;
    });
    this.updateNovel({ ...novel, volumes: updatedVolumes, lastUpdated: Date.now() });
  }

  deleteChapter(novelId: string, volumeId: string, chapterId: string) {
    const novel = this.novels().find(n => n.id === novelId);
    if (!novel) return;
    const updatedVolumes = novel.volumes.map(v => {
      if (v.id === volumeId) {
        return { ...v, chapters: v.chapters.filter(c => c.id !== chapterId) };
      }
      return v;
    });
    this.updateNovel({ ...novel, volumes: updatedVolumes, lastUpdated: Date.now() });
  }

  updateChapterContent(novelId: string, volumeId: string, chapterId: string, content: string) {
    const novel = this.novels().find(n => n.id === novelId);
    if (!novel) return;
    const updatedVolumes = novel.volumes.map(v => {
      if (v.id === volumeId) {
        const updatedChapters = v.chapters.map(c => 
          c.id === chapterId ? { ...c, content } : c
        );
        return { ...v, chapters: updatedChapters };
      }
      return v;
    });
    this.updateNovel({ ...novel, volumes: updatedVolumes, lastUpdated: Date.now() });
  }

  private getRandomColor() {
    const colors = ['bg-amber-700', 'bg-blue-700', 'bg-emerald-700', 'bg-rose-700', 'bg-slate-700', 'bg-purple-700', 'bg-red-900', 'bg-cyan-800'];
    return colors[Math.floor(Math.random() * colors.length)];
  }
}
