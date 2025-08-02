import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { JournalListComponent } from './journal-list/journal-list.component';
import { JournalCreateComponent } from './journal-create/journal-create.component';
import { JournalDetailComponent } from './journal-detail/journal-detail.component';

const routes: Routes = [
  { path: '', component: JournalListComponent },
  { path: 'new', component: JournalCreateComponent },
  { path: ':id', component: JournalDetailComponent },
];


@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class JournalRoutingModule { }
