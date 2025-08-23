  import { Component, HostListener, ViewChild, ElementRef, OnInit } from '@angular/core';
  import { CommonModule } from '@angular/common';
  import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
  import { EntryDetailModalComponent } from '../entry-detail-modal/entry-detail-modal.component';



  export interface Entry {
    date: string;
    title: string;
    content: string;
    feeling: string;
    media?: File[];
  }

  @Component({
    selector: 'app-journal-weekly',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, EntryDetailModalComponent],
    templateUrl: './journal-weekly.component.html',
    styleUrls: ['./journal-weekly.component.css'],
  })
  export class JournalWeeklyComponent implements OnInit {
    @ViewChild('sidebar') sidebar!: ElementRef<HTMLDivElement>;

    // carousel state
    hoverIndex: number | null = null;
    activeCard = 2; // center by default (will be adjusted in ngOnInit)
    readonly GAP = 140; // px between card centers
    readonly VARY_SCALE = 0.08;

    ngOnInit(): void {
      this.activeCard = 2;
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

    constructor(private fb: FormBuilder) {
      this.entryForm = this.fb.group({
        title: ['', Validators.required],
        content: ['', Validators.required],
        feeling: ['😊', Validators.required],
        media: [[]],
      });
    }

    // Sidebar resizing
    @HostListener('document:mousemove', ['$event'])
    onMouseMove(event: MouseEvent) {
      if (!this.isResizing) return;
      const dx = event.clientX - this.startX;
      const newWidth = Math.min(Math.max(this.startWidth + dx, 60), 500);
      if (this.resizeRAF !== null) cancelAnimationFrame(this.resizeRAF);
      this.resizeRAF = requestAnimationFrame(() => (this.sidebarWidth = newWidth));
    }

    @HostListener('document:mouseup')
    onMouseUp() {
      this.isResizing = false;
      if (this.resizeRAF !== null) cancelAnimationFrame(this.resizeRAF);
      this.resizeRAF = null;
    }

    onMouseDown(event: MouseEvent) {
      this.isResizing = true;
      this.startX = event.clientX;
      this.startWidth = this.sidebarWidth;
      event.preventDefault();
    }

    @HostListener('document:keydown', ['$event'])
    onKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft' && this.sidebarWidth > 60) this.sidebarWidth = Math.max(60, this.sidebarWidth - 10);
      else if (event.key === 'ArrowRight' && this.sidebarWidth < 500) this.sidebarWidth = Math.min(500, this.sidebarWidth + 10);
      else if (event.key === 'Escape' && this.isCollapsed) this.toggleCollapse();
    }

    toggleCollapse() {
      this.isCollapsed = !this.isCollapsed;
      this.sidebarWidth = this.isCollapsed ? 60 : 250;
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
    prevWeek() { if (this.currentWeek > 0) this.currentWeek--; }
    nextWeek() { if (this.currentWeek < this.totalWeeks - 1) this.currentWeek++; }

    get weekLabel() {
      const base = new Date(this.weeks[0][0].date);
      const start = new Date(base.getTime() + this.currentWeek * 7 * 24 * 60 * 60 * 1000);
      const end = new Date(start.getTime() + 4 * 24 * 60 * 60 * 1000);
      const fmt = (d: Date) => d.toISOString().slice(0, 10);
      return `${fmt(start)} → ${fmt(end)}, 2025`;
    }

    get currentWeekEntries(): (Entry | null)[] {
      const data = this.weeks[this.currentWeek] || [];
      const arr: (Entry | null)[] = [...data];
      while (arr.length < 5) arr.push(null);
      return arr;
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