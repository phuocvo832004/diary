import { Routes } from '@angular/router';

export const routes: Routes = [

   { path: '', redirectTo: 'journal', pathMatch: 'full' },
   { path: 'journal', loadComponent: () => import('./features/journal-weekly/journal-weekly.component').then(m => m.JournalWeeklyComponent) },


  { path: '**', redirectTo: '' }
];
