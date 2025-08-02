import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LayoutComponent } from './layout/layout.component';

const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      { path: '', redirectTo: 'journal', pathMatch: 'full' },
      { path: 'journal', loadChildren: () => import('../journal/journal.module').then(m => m.JournalModule) },
      { path: 'timeline', loadChildren: () => import('../timeline/timeline.module').then(m => m.TimelineModule) },
      { path: 'chat', loadChildren: () => import('../chat/chat.module').then(m => m.ChatModule) },
    ]
  }
];


@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class LayoutRoutingModule { }
