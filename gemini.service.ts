
import { Injectable } from '@angular/core';
import { GoogleGenAI } from "@google/genai";

@Injectable({
  providedIn: 'root'
})
export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    let apiKey = '';
    try {
      // Safety check: process.env is usually not available in browser runtime 
      // unless replaced by build tools. This prevents ReferenceError.
      // @ts-ignore
      if (typeof process !== 'undefined' && process.env) {
        // @ts-ignore
        apiKey = process.env['API_KEY'] || '';
      }
    } catch (e) {
      console.warn('Environment variables not accessible');
    }

    this.ai = new GoogleGenAI({ apiKey });
  }

  async generateIdeas(context: string): Promise<string> {
    try {
      const isPersian = /[آ-ی]/.test(context);
      const languageInstruction = isPersian ? "Answer strictly in Persian (Farsi)." : "Answer in English.";
      
      const prompt = context.trim().length < 20 
        ? `You are a creative writing assistant. The user hasn't started writing yet. Suggest 3 unique and catching opening scenes or plot hooks for a mystery/adventure novel. ${languageInstruction}`
        : `You are a creative writing assistant. Analyze the context below and suggest 3 creative plot twists or continuations. ${languageInstruction}
           Context: ${context}`;

      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      return response.text;
    } catch (error: unknown) {
      this.safeLog('Gemini API Error', error);
      return 'Connection error. Please try again.';
    }
  }

  async proofread(text: string): Promise<string> {
    if (!text || text.trim().length < 5) return "Write something first!";
    
    try {
      const isPersian = /[آ-ی]/.test(text);
      const languageInstruction = isPersian ? "The output must be in Persian (Farsi)." : "The output must be in English.";

      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `You are an expert editor. Rewrite the following text to improve flow, grammar, and vocabulary while keeping the original tone. Return ONLY the rewritten text, do not add introductory text. ${languageInstruction}
        
        Text: ${text}`,
      });
      return response.text;
    } catch (error: unknown) {
      this.safeLog('Gemini API Error', error);
      return text;
    }
  }

  async continueStory(context: string): Promise<string> {
    try {
      const isPersian = /[آ-ی]/.test(context);
      const languageInstruction = isPersian ? "Write in Persian (Farsi)." : "Write in English.";

      const prompt = context.trim().length < 10
        ? `Write a compelling opening paragraph for a novel. ${languageInstruction}`
        : `Continue the following story. Write about 100-150 words that naturally follow the style and tone. Do not repeat the context. ${languageInstruction}
           
           Story Context: ${context}`;

      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      return response.text;
    } catch (error: unknown) {
      this.safeLog('Gemini API Error', error);
      return '';
    }
  }

  private safeLog(context: string, error: unknown) {
    let msg = 'Unknown';
    if (typeof error === 'string') msg = error;
    else if (error instanceof Error) msg = error.message;
    else if (error && typeof error === 'object') msg = (error as any).message || 'Object Error';
    console.error(`${context}: ${msg}`);
  }
}
