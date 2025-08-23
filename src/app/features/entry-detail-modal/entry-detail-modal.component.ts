import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface Entry {
  date: string;
  title: string;
  content: string;
  feeling: string;
  media?: File[];
}

@Component({
  selector: 'app-entry-detail-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './entry-detail-modal.component.html',
})
export class EntryDetailModalComponent {
  @Input() entry!: Entry;
  @Output() close = new EventEmitter<void>();

  // expose window.URL to template
  public URL = window.URL;

  onClose() {
    this.close.emit();
  }
}
