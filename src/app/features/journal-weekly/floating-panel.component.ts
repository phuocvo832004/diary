import { Component, EventEmitter, Input, Output, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-floating-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fp-root">
      <div class="fp-backdrop" (click)="onBackdrop($event)"></div>

      <div class="fp-panel" role="dialog" aria-modal="true" aria-label="Entry viewer">
        <div class="fp-media" #contentHost aria-hidden="false"></div>

        <aside class="fp-comments">
          <div class="comments-top">
            <div class="cmp-left">
              <div class="meta-title">{{ entry?.title }}</div>
              <div class="meta-sub">🗓️ {{ entry?.date }} · {{ entry?.feeling }}</div>
            </div>
            <div class="cmp-right">
              <button class="close-btn" (click)="close.emit()" aria-label="Close">✕</button>
            </div>
          </div>

          <div class="comments-list" role="log" aria-live="polite">
            <ng-container *ngIf="entry?.comments?.length; else noComm">
              <div *ngFor="let c of entry?.comments" class="comment-row">
                <div class="avatar-sm">👤</div>
                <div class="comment-body">
                  <div class="row-head">
                    <span class="name">User</span>
                    <span class="time">{{ c.date | date:'short' }}</span>
                  </div>
                  <div class="row-text">{{ c.text }}</div>
                </div>
              </div>
            </ng-container>
            <ng-template #noComm>
              <div class="no-comments">Chưa có bình luận — hãy để lại phản hồi đầu tiên.</div>
            </ng-template>
          </div>

          <div class="composer">
            <div class="composer-inner">
              <textarea [(ngModel)]="draft" rows="2" placeholder="Bình luận..." aria-label="Write a comment"></textarea>
              <button class="send" (click)="submit()" [disabled]="!draft.trim()">Gửi</button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  `,
  styles: [
    `:host { all: initial; }
     .fp-root { position: fixed; inset: 0; z-index: 2400; font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial; }

     .fp-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.72); backdrop-filter: blur(4px) brightness(0.7); transition: opacity 220ms ease; }

  .fp-panel { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: min(96vw, 1200px); height: min(88vh, 880px); display: flex; border-radius: 8px; overflow: hidden; box-shadow: 0 30px 80px rgba(2,6,23,0.7); background: lightgray; }

     /* media area (left) - show image/content full bleed */
  .fp-media { position:relative; flex: 1 1 66%; min-width: 420px; background: lightgray; display:flex; align-items:center; justify-content:center; overflow:auto; }
  .fp-media::before { content: ''; position: absolute; inset: 0; background: lightgray; z-index: 0; }
  .fp-media > * { position: relative; z-index: 1; }
  .fp-media img, .fp-media video { max-width:100%; max-height:100%; object-fit:contain; display:block; background: transparent !important; }

     /* comments column (right) - dark */
  .fp-comments { width: 360px; max-width: 42%; min-width: 280px; background: gray; color:#ffffff; display:flex; flex-direction:column; }

     .comments-top { display:flex; align-items:center; justify-content:space-between; padding:14px 12px; border-bottom: 1px solid rgba(255,255,255,0.04); }
     .meta-title { font-weight:700; font-size:15px; color:#f8fafc; }
     .meta-sub { font-size:12px; color:#9aa6b8; margin-top:4px; }
     .close-btn { background:transparent; border:0; color:#cbd5e1; font-size:18px; padding:6px; cursor:pointer; }

     .comments-list { padding:12px; overflow:auto; flex:1 1 auto; display:flex; flex-direction:column; gap:10px; }
     .comment-row { display:flex; gap:10px; align-items:flex-start; }
     .avatar-sm { width:36px; height:36px; border-radius:8px; background:#0b1220; display:flex; align-items:center; justify-content:center; color:#9aa6b8; font-size:14px; flex-shrink:0; }
     .comment-body { background: linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01)); border: 1px solid rgba(255,255,255,0.03); padding:10px; border-radius:8px; flex:1; }
     .row-head { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px; }
     .name { font-weight:700; font-size:13px; color:#eef2ff; }
     .time { font-size:11px; color:#9aa6b8; }
     .row-text { color:#dbeafe; font-size:13px; line-height:1.5; }
     .no-comments { color:#9aa6b8; font-size:13px; padding:8px 0; }

     .composer { padding:12px; border-top:1px solid rgba(255,255,255,0.03); background: linear-gradient(180deg, rgba(255,255,255,0.01), rgba(255,255,255,0.02)); }
     .composer-inner { display:flex; gap:8px; align-items:center; }
     .composer textarea { flex:1; min-height:44px; max-height:120px; resize:none; padding:10px 12px; border-radius:10px; border:1px solid rgba(255,255,255,0.04); background: rgba(6,10,15,0.35); color:#e6eef8; font-size:13px; }
     .composer .send { background: linear-gradient(90deg,#ff6b6b,#ff8a65); color:white; border:0; padding:8px 12px; border-radius:8px; cursor:pointer; box-shadow: 0 6px 18px rgba(255,107,107,0.16); }
     .composer .send[disabled] { opacity:0.45; cursor:not-allowed; }

     /* small screens: stack */
     @media (max-width: 900px) {
       .fp-panel { width: 94vw; height: 92vh; flex-direction: column; }
       .fp-media { min-height: 50%; min-width: unset; }
       .fp-comments { width:100%; max-width:100%; min-width:unset; height: 42%; }
     }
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
    const host = this.contentHost?.nativeElement;
    if (!host) return;
    // clear previous (defensive)
    // preserve formatting by wrapping in a container when needed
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
