import { Component, EventEmitter, Input, OnDestroy, Output, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { Subscription } from 'rxjs';
import {
  OperationRecord,
  OperationType,
  OPERATION_LABELS,
  OPERATION_ICONS,
} from '../../models/models';
import { OperationHistoryService } from '../../services/operation-history.service';

@Component({
  selector: 'app-replay-panel',
  templateUrl: './replay-panel.component.html',
  styleUrls: ['./replay-panel.component.scss'],
})
export class ReplayPanelComponent implements OnDestroy, AfterViewChecked {
  @Input() records: OperationRecord[] = [];
  @Output() frameChange = new EventEmitter<number>();
  @Output() exit = new EventEmitter<void>();

  @ViewChild('operationList') operationList!: ElementRef;

  hoveredDotIndex = -1;
  speedOptions = [0.5, 1, 2, 4];
  isDragging = false;
  private lastScrolledFrame = -1;

  private subscriptions: Subscription[] = [];

  constructor(public historyService: OperationHistoryService) {
    this.subscriptions.push(
      historyService.currentFrame$.subscribe(frame => {
        this.frameChange.emit(frame);
      })
    );
  }

  get currentFrame(): number {
    return this.historyService.currentFrame;
  }

  get isPlaying(): boolean {
    return this.historyService.isPlaying;
  }

  get playbackSpeed(): number {
    return this.historyService.playbackSpeed;
  }

  get totalFrames(): number {
    return this.records.length;
  }

  get progressPercent(): number {
    if (this.totalFrames === 0) return 0;
    if (this.currentFrame < 0) return 0;
    return ((this.currentFrame + 1) / this.totalFrames) * 100;
  }

  ngAfterViewChecked(): void {
    this.scrollToActiveItem();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(s => s.unsubscribe());
  }

  private scrollToActiveItem(): void {
    if (this.currentFrame === this.lastScrolledFrame || !this.operationList) return;
    
    const activeItem = document.getElementById('op-item-' + this.currentFrame);
    if (activeItem) {
      const container = this.operationList.nativeElement;
      const containerRect = container.getBoundingClientRect();
      const itemRect = activeItem.getBoundingClientRect();
      
      if (itemRect.top < containerRect.top || itemRect.bottom > containerRect.bottom) {
        activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      this.lastScrolledFrame = this.currentFrame;
    }
  }

  getOperationLabel(type: OperationType): string {
    return OPERATION_LABELS[type] || type;
  }

  getOperationIcon(type: OperationType): string {
    return OPERATION_ICONS[type] || '📌';
  }

  formatTime(date: Date): string {
    const d = new Date(date);
    return d.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  getDotPosition(index: number): string {
    if (this.records.length <= 1) return '50%';
    const padding = 16;
    const usableWidth = 100;
    const percent = padding + (index / (this.records.length - 1)) * (usableWidth - 2 * padding / usableWidth * 100);
    return ((index / (this.records.length - 1)) * 90 + 5) + '%';
  }

  togglePlayback(): void {
    if (this.isPlaying) {
      this.historyService.pausePlayback();
    } else {
      this.historyService.startPlayback();
    }
  }

  onOperationClick(index: number): void {
    this.historyService.pausePlayback();
    this.historyService.seekToFrame(index);
  }

  onProgressBarClick(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const percent = (event.clientX - rect.left) / rect.width;
    const frame = Math.round(percent * this.totalFrames) - 1;
    this.historyService.pausePlayback();
    this.historyService.seekToFrame(frame);
  }

  onTimelineClick(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const percent = (event.clientX - rect.left) / rect.width;
    const frame = Math.round(percent * (this.totalFrames - 1));
    this.historyService.pausePlayback();
    this.historyService.seekToFrame(frame);
  }

  onSpeedChange(speed: number): void {
    this.historyService.setPlaybackSpeed(speed);
  }

  exitReplay(): void {
    this.exit.emit();
  }

  onThumbMouseDown(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
    this.historyService.pausePlayback();
    this.handleDrag(event);

    const handleMouseMove = (e: MouseEvent) => {
      if (this.isDragging) {
        this.handleDrag(e);
      }
    };

    const handleMouseUp = () => {
      this.isDragging = false;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }

  private handleDrag(event: MouseEvent): void {
    const progressBar = document.querySelector('.progress-bar-track') as HTMLElement;
    if (!progressBar) return;

    const rect = progressBar.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const frame = Math.round(percent * this.totalFrames) - 1;
    this.historyService.seekToFrame(frame);
  }
}
