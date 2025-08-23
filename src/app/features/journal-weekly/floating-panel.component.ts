import { Component, EventEmitter, Input, Output, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-floating-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fp-backdrop" (click)="onBackdrop($event)"></div>
    <div class="fp-panel">
      <div class="fp-main">
        <div class="fp-header">
          <div class="meta">🗓️ {{ entry?.date }} <span class="ml-2">{{ entry?.feeling }}</span></div>
          <button class="close" (click)="close.emit()">✕</button>
        </div>
        <h2 class="title">{{ entry?.title }}</h2>
        <div class="content" #contentHost></div>
      </div>
      <aside class="fp-sidebar">
        <h4>Comments</h4>
        <div class="comments">
          <div *ngFor="let c of entry?.comments" class="comment">
            <div class="c-meta">User • {{ c.date }}</div>
            <div class="c-text">{{ c.text }}</div>
          </div>
        </div>
        <textarea [(ngModel)]="draft" rows="3" placeholder="Add a comment..."></textarea>
        <button (click)="submit()">Add Comment</button>
      </aside>
    </div>
  `,
  styles: [
    `:host { position: fixed; inset: 0; z-index: 2000; display:block; }
     .fp-backdrop { position: fixed; inset: 0; background: transparent; }
     .fp-panel { position: fixed; top:50vh; left:50vw; transform: translate(-50%, -50%); width:70vw; height:80vh; display:flex; gap:1rem; background:#fff; box-shadow:0 20px 40px rgba(0,0,0,0.08); border-radius:12px; overflow:hidden; }
     .fp-main { flex:1; padding:1.25rem; overflow:auto; }
     .fp-sidebar { width:320px; border-left:1px solid #eee; padding:1rem; display:flex; flex-direction:column; }
     .fp-header { display:flex; align-items:center; justify-content:space-between; }
     .close{ background:transparent;border:0;font-size:1.125rem; }
     .comments{ flex:1; overflow:auto; margin:0.5rem 0; }
     .comment{ background:#f8fafc; padding:0.5rem; border-radius:8px; margin-bottom:0.5rem }
     textarea{ width:100%; }
    `],
})
export class FloatingPanelComponent {
  @Input() entry: any = null;
  @Output() close = new EventEmitter<void>();
  @Output() addComment = new EventEmitter<string>();

  draft = '';
  @ViewChild('contentHost', { read: ElementRef, static: true }) contentHost!: ElementRef<HTMLElement>;

  // Attach an external node (moved from the card) into the panel content area
  attachNode(node: Node) {
    const host = this.contentHost.nativeElement;
    host.appendChild(node);
  }

  submit() {
    if (!this.draft || !this.draft.trim()) return;
    this.addComment.emit(this.draft.trim());
    this.draft = '';
  }

  onBackdrop(e: MouseEvent) {
    // swallow clicks on backdrop so parent page doesn't receive them; emit close on click
    e.stopPropagation();
    this.close.emit();
  }
}
