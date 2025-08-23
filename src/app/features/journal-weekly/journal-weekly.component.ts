  import { Component, HostListener, ViewChild, ElementRef, OnInit, OnDestroy, Injector, createComponent, ComponentRef, EnvironmentInjector } from '@angular/core';
  import { CommonModule } from '@angular/common';
  import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
  import { EntryDetailModalComponent } from '../entry-detail-modal/entry-detail-modal.component';
  import { FloatingPanelComponent } from './floating-panel.component';



  interface Comment {
    text: string;
    date: string;
    userId: string;
  }

  export interface Entry {
    date: string;
    title: string;
    content: string;
    feeling: string;
    media?: File[];
    comments?: Comment[];
  }

  @Component({
    selector: 'app-journal-weekly',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, FormsModule, EntryDetailModalComponent],
    templateUrl: './journal-weekly.component.html',
    styleUrls: ['./journal-weekly.component.css'],
  })
  export class JournalWeeklyComponent implements OnInit {
  floatingRef: ComponentRef<FloatingPanelComponent> | null = null;
  // store moved node info to restore later
  private movedNode: { node: Node; originalParent: Node; nextSibling: Node | null } | null = null;
    @ViewChild('sidebar') sidebar!: ElementRef<HTMLDivElement>;

    // carousel state
    hoverIndex: number | null = null;
    expandedIndex: number | null = null;
    activeCard = 2; // center by default (will be adjusted in ngOnInit)
    readonly GAP = 140; // px between card centers
    readonly VARY_SCALE = 0.08;
    newComment: string = '';

    ngOnInit(): void {
      this.activeCard = 2;
    }

    // small helper to set hover index only when not expanded
    onHover(i: number | null) {
      if (this.expandedIndex !== null) return;
      this.hoverIndex = i;
    }

    @HostListener('window:keydown', ['$event'])
    onWindowKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') this.nextCard();
      else if (e.key === 'ArrowLeft') this.prevCard();
    }

  prevCard() { this.activeCard = Math.max(0, this.activeCard - 1); }
  nextCard() { this.activeCard = Math.min(4, this.activeCard + 1); }
    isFar(i: number): boolean { return Math.abs(i - this.activeCard) > 3; }

    getCardStyle(i: number) {
      // If hovering, compute a small spread so the hovered card stands out
      if (this.hoverIndex !== null) {
        const offset = i - this.hoverIndex;
        const abs = Math.abs(offset);
        const x = offset * (this.GAP + Math.max(0, 20 - abs * 6));
        const scale = i === this.hoverIndex ? 1.06 : Math.max(0.82, 1 - abs * this.VARY_SCALE);
        const y = abs * 6;
        const transform = `translateX(${x}px) translateY(${y}px) scale(${scale})`;
        const styles: { [k: string]: string } = {
          transform,
          zIndex: String(200 - abs * 10),
          transition: 'transform 320ms cubic-bezier(.2,.9,.25,1), opacity 280ms ease',
        };
        styles['opacity'] = abs > 3 ? '0' : '1';
        if (abs > 3) styles['pointerEvents'] = 'none';
        return styles;
      }

      const offset = i - this.activeCard;
      const abs = Math.abs(offset);
      const x = offset * this.GAP;
      const scale = Math.max(0.82, 1 - abs * this.VARY_SCALE);
      const y = abs * 6;
      const transform = `translateX(${x}px) translateY(${y}px) scale(${scale})`;
      const styles: { [k: string]: string } = {
        transform,
        zIndex: String(100 - abs),
        transition: 'transform 320ms cubic-bezier(.2,.9,.25,1), opacity 280ms ease',
      };
      styles['opacity'] = abs > 3 ? '0' : '1';
      if (abs > 3) styles['pointerEvents'] = 'none';
      return styles;
    }

    // Data
    weeks: Entry[][] = [
      [
        { date: '2025-07-28', title: 'Ngày 1', content: 'Học WebSocket', feeling: '😊' },
        { date: '2025-07-29', title: 'Ngày 2', content: 'Xử lý lỗi API', feeling: '😌' },
        { date: '2025-07-30', title: 'Ngày 3', content: 'Tìm hiểu RxJS', feeling: '😃' },
        { date: '2025-07-31', title: 'Ngày 4', content: 'Test unit', feeling: '😴' },
        { date: '2025-08-01', title: 'Ngày 5', content: 'Triển khai CI/CD', feeling: '🤔' },
      ],
      [
        { date: '2025-08-04', title: 'Ngày 6', content: 'Thiết kế UI', feeling: '😊' },
        { date: '2025-08-05', title: 'Ngày 7', content: 'Tối ưu performance', feeling: '😌' },
        { date: '2025-08-06', title: 'Ngày 8', content: 'Học Chart.js', feeling: '😃' },
        { date: '2025-08-07', title: 'Ngày 9', content: 'Fix bug chat', feeling: '😴' },
        { date: '2025-08-08', title: 'Ngày 10', content: 'Code review', feeling: '🤔' },
      ],
    ];
    currentWeek = 0;
    totalWeeks = 26;
    selectedEntry: Entry | null = null;

    // Sidebar state
    sidebarWidth = 250;
    isResizing = false;
    startX = 0;
    startWidth = 0;
    resizeRAF: number | null = null;
    isCollapsed = false;
    activeSection: string | null = null;

    // Modal form state
    showForm = false;
    formDate = '';
    entryForm: FormGroup;

  constructor(private fb: FormBuilder, private injector: Injector) {
      this.entryForm = this.fb.group({
        title: ['', Validators.required],
        content: ['', Validators.required],
        feeling: ['😊', Validators.required],
        media: [[]],
      });
    }

    ngOnDestroy(): void {
      this.destroyFloating();
    }

    // Sidebar resizing (mouse + touch)
    @HostListener('document:mousemove', ['$event'])
    onMouseMove(event: MouseEvent) {
      if (!this.isResizing) return;
      const dx = event.clientX - this.startX;
      this.updateWidthFromDelta(dx);
    }

    @HostListener('document:mouseup')
    onMouseUp() {
      this.stopResizing();
    }

    onMouseDown(event: MouseEvent) {
      this.startResizing(event.clientX);
      event.preventDefault();
    }

    // Touch support
    onTouchStart(event: TouchEvent) {
      const t = event.touches[0];
      if (!t) return;
      this.startResizing(t.clientX);
      // prevent mobile page scrolling while resizing
      event.preventDefault();
    }

    @HostListener('document:touchmove', ['$event'])
    onTouchMove(event: TouchEvent) {
      if (!this.isResizing) return;
      const t = event.touches[0];
      if (!t) return;
      const dx = t.clientX - this.startX;
      this.updateWidthFromDelta(dx);
    }

    @HostListener('document:touchend')
    onTouchEnd() {
      this.stopResizing();
    }

    startResizing(clientX: number) {
      this.isResizing = true;
      this.startX = clientX;
      this.startWidth = this.sidebarWidth;
      // hint to browser for smoother animations
      document.body.style.userSelect = 'none';
      document.body.style.touchAction = 'none';
    }

    stopResizing() {
      this.isResizing = false;
      if (this.resizeRAF !== null) cancelAnimationFrame(this.resizeRAF);
      this.resizeRAF = null;
      document.body.style.userSelect = '';
      document.body.style.touchAction = '';

      // Snap behavior: if width is very small, collapse; otherwise, if near default, snap to default
      const COLLAPSE_THRESHOLD = 90; // px
      const DEFAULT_WIDTH = 250;
      const collapsed = this.sidebarWidth < COLLAPSE_THRESHOLD;
      // Apply final snap
      if (collapsed) {
        this.isCollapsed = true;
        this.sidebarWidth = 60;
      } else {
        this.isCollapsed = false;
        // if close to default, snap to default for a clean state
        if (Math.abs(this.sidebarWidth - DEFAULT_WIDTH) < 40) this.sidebarWidth = DEFAULT_WIDTH;
      }

      // Add temporary snap class on aside for smooth final transition
      const asideEl = this.sidebar?.nativeElement;
      if (asideEl) {
        asideEl.classList.add('aside-snap');
        setTimeout(() => asideEl.classList.remove('aside-snap'), 260);
      }
    }

    updateWidthFromDelta(dx: number) {
      const newWidth = Math.min(Math.max(this.startWidth + dx, 60), 500);
      if (this.resizeRAF !== null) cancelAnimationFrame(this.resizeRAF);
      this.resizeRAF = requestAnimationFrame(() => (this.sidebarWidth = newWidth));
    }

    @HostListener('document:keydown', ['$event'])
    onKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft' && this.sidebarWidth > 60) this.sidebarWidth = Math.max(60, this.sidebarWidth - 10);
      else if (event.key === 'ArrowRight' && this.sidebarWidth < 500) this.sidebarWidth = Math.min(500, this.sidebarWidth + 10);
      else if (event.key === 'Escape' && this.isCollapsed) this.toggleCollapse();
    }

        toggleCollapse() {
      this.isCollapsed = !this.isCollapsed;
    }

    navigate(section: string, event: MouseEvent) {
      event.preventDefault();
      this.activeSection = section;
      console.log(`Navigating to ${section}`);
    }

    isActive(section: string): boolean { return this.activeSection === section; }

    // Entry details
    openDetail(entry: Entry) { this.selectedEntry = entry; }
    closeDetail() { this.selectedEntry = null; }

    // Week navigation
    prevWeek() {
      if (this.currentWeek > 0) {
        this.currentWeek--;
      }
      this.expandedIndex = null;
    }

    nextWeek() {
      if (this.currentWeek < this.totalWeeks - 1) {
        this.currentWeek++;
      }
      this.expandedIndex = null;
    }

    // Card expansion handling
    toggleExpand(index: number, entry: Entry) {
      if (this.expandedIndex === index) {
        this.closeExpanded();
        this.destroyFloating();
        return;
      }

      // open floating panel outside DOM; do NOT mark the in-DOM card as expanded
      this.expandedIndex = null;
      this.openFloating(entry);
    }

    closeExpanded(event?: Event) {
      if (event) {
        event.stopPropagation();
      }
      this.expandedIndex = null;
      this.destroyFloating();
    }

    openFloating(entry: Entry) {
      this.destroyFloating();
      const env = this.injector.get(EnvironmentInjector);
      const comp = createComponent(FloatingPanelComponent, { environmentInjector: env, elementInjector: this.injector });

      // attach to body
      document.body.appendChild(comp.location.nativeElement);
      comp.instance.entry = entry;
      comp.instance.close.subscribe(() => {
        this.closeExpanded();
      });
      comp.instance.addComment.subscribe((text: string) => {
        entry.comments = entry.comments || [];
        entry.comments.push({ text, date: new Date().toISOString(), userId: 'current-user' });
      });

      // FLIP: find the card content node and move it into the floating panel
      const cardEl = document.querySelector(`[data-card-index="${this.currentCardIndexForEntry(entry)}"]`);
      if (cardEl) {
        const contentEl = cardEl.querySelector('.card-content');
        if (contentEl) {
          // measure first
          const fromRect = (contentEl as HTMLElement).getBoundingClientRect();

          // move the node
          this.movedNode = { node: contentEl, originalParent: contentEl.parentNode as Node, nextSibling: contentEl.nextSibling };
          comp.instance.attachNode(contentEl);

          // measure after move
          requestAnimationFrame(() => {
            const toRect = (comp.location.nativeElement.querySelector('.card-content') as HTMLElement).getBoundingClientRect();
            const dx = fromRect.left - toRect.left;
            const dy = fromRect.top - toRect.top;
            const dw = fromRect.width / toRect.width;
            const dh = fromRect.height / toRect.height;

            const movedEl = comp.location.nativeElement.querySelector('.card-content') as HTMLElement;
            movedEl.style.transformOrigin = 'top left';
            movedEl.style.transition = 'transform 360ms cubic-bezier(.2,.9,.25,1)';
            movedEl.style.transform = `translate(${dx}px, ${dy}px) scale(${dw}, ${dh})`;

            requestAnimationFrame(() => {
              movedEl.style.transform = '';
            });
          });
        }
      }

      this.floatingRef = comp;
    }

    destroyFloating() {
      if (this.floatingRef) {
        // if we moved a node into the floating panel, restore it back to original place
        if (this.movedNode) {
          try {
            // find the moved node inside floating
            const moved = this.movedNode.node as Node;
            if (moved && this.movedNode.originalParent) {
              // restore
              this.movedNode.originalParent.insertBefore(moved, this.movedNode.nextSibling);
            }
          } catch (e) {}
          this.movedNode = null;
        }

        try { this.floatingRef.destroy(); } catch (e) {}
        if (this.floatingRef.location && this.floatingRef.location.nativeElement && this.floatingRef.location.nativeElement.parentNode) {
          this.floatingRef.location.nativeElement.parentNode.removeChild(this.floatingRef.location.nativeElement);
        }
        this.floatingRef = null;
      }
    }

    // Comment handling
    getComments(entry: Entry): Comment[] {
      return entry.comments || [];
    }

    addComment(entry: Entry) {
      if (!this.newComment.trim()) return;
      
      if (!entry.comments) {
        entry.comments = [];
      }

      entry.comments.push({
        text: this.newComment,
        date: new Date().toISOString(),
        userId: 'current-user' // In a real app, this would come from auth service
      });

      this.newComment = '';
    }

    get weekLabel() {
      const fmt = (d: Date) => d.toISOString().slice(0, 10);
      return `${fmt(this.weekStart)} → ${fmt(new Date(this.weekStart.getTime() + 4 * 24 * 60 * 60 * 1000))}, ${this.weekStart.getFullYear()}`;
    }

    get weekStart(): Date {
      const base = new Date(this.weeks[0][0].date);
      return new Date(base.getTime() + this.currentWeek * 7 * 24 * 60 * 60 * 1000);
    }

    get currentWeekEntries(): (Entry | null)[] {
      const data = this.weeks[this.currentWeek] || [];
      const arr: (Entry | null)[] = [...data];
      while (arr.length < 5) arr.push(null);
      return arr;
    }

    trackByIndex(index: number, _item: Entry | null) {
      return index;
    }

    // find the card index for an entry in the currentWeekEntries array
    currentCardIndexForEntry(entry: Entry): number {
      const arr = this.currentWeekEntries;
      for (let i = 0; i < arr.length; i++) {
        const e = arr[i];
        if (!e) continue;
        if (e === entry) return i;
        if (e.date === entry.date && e.title === entry.title) return i;
      }
      return -1;
    }

    // Form handling
    openFormFor(date: string) {
      this.formDate = date;
      this.entryForm.reset({ title: '', content: '', feeling: '😊', media: [] });
      this.showForm = true;
    }

    closeForm() { this.showForm = false; }

    onMediaChange(event: Event) {
      const input = event.target as HTMLInputElement;
      if (!input.files || input.files.length === 0) return;
      const files = Array.from(input.files);
      this.entryForm.patchValue({ media: files });
    }

    submitForm() {
      if (this.entryForm.invalid) return;
      const newEntry: Entry = { date: this.formDate, ...(this.entryForm.value as any) };
      if (!this.weeks[this.currentWeek]) this.weeks[this.currentWeek] = [];
      this.weeks[this.currentWeek].push(newEntry);
      this.showForm = false;
    }

    createObjectURL(file: File): string { return URL.createObjectURL(file); }
  }