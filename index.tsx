

import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './src/app.component';
import { provideExperimentalZonelessChangeDetection } from '@angular/core';

bootstrapApplication(AppComponent, {
  providers: [
    provideExperimentalZonelessChangeDetection()
  ]
}).catch(err => {
  // Safe error logging to avoid circular JSON structure errors in console
  const msg = err?.message || (typeof err === 'string' ? err : 'Unknown Bootstrap Error');
  console.error(`Bootstrap Error: ${msg}`);
});

// AI Studio always uses an `index.tsx` file for all project types.
