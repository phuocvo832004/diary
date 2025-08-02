import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TimelineViewComponent } from './timeline-view/timeline-view.component';

const routes: Routes = [
  { path: '', component: TimelineViewComponent }
];


@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TimelineRoutingModule { }
