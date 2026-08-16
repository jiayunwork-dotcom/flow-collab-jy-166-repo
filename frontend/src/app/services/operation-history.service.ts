import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import {
  OperationType,
  OperationRecord,
  DiagramSnapshot,
  Node,
  Edge,
  Lane,
} from '../models/models';

const MAX_RECORDS = 500;

@Injectable({
  providedIn: 'root',
})
export class OperationHistoryService {
  private records: OperationRecord[] = [];
  private nextId = 1;
  private isReplayingSubject = new BehaviorSubject<boolean>(false);
  private currentFrameSubject = new BehaviorSubject<number>(-1);
  private isPlayingSubject = new BehaviorSubject<boolean>(false);
  private playbackSpeedSubject = new BehaviorSubject<number>(1);

  isReplaying$ = this.isReplayingSubject.asObservable();
  currentFrame$ = this.currentFrameSubject.asObservable();
  isPlaying$ = this.isPlayingSubject.asObservable();
  playbackSpeed$ = this.playbackSpeedSubject.asObservable();

  private savedSnapshot: DiagramSnapshot | null = null;
  private playbackTimer: any = null;

  get isReplaying(): boolean {
    return this.isReplayingSubject.value;
  }

  get currentFrame(): number {
    return this.currentFrameSubject.value;
  }

  get isPlaying(): boolean {
    return this.isPlayingSubject.value;
  }

  get playbackSpeed(): number {
    return this.playbackSpeedSubject.value;
  }

  get allRecords(): OperationRecord[] {
    return this.records;
  }

  get totalFrames(): number {
    return this.records.length;
  }

  private takeSnapshot(nodes: Node[], edges: Edge[], lanes: Lane[]): DiagramSnapshot {
    return {
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges)),
      lanes: JSON.parse(JSON.stringify(lanes)),
    };
  }

  record(
    type: OperationType,
    operatorName: string,
    operatorColor: string,
    description: string,
    beforeNodes: Node[],
    beforeEdges: Edge[],
    beforeLanes: Lane[],
    afterNodes: Node[],
    afterEdges: Edge[],
    afterLanes: Lane[]
  ): void {
    if (this.isReplaying) return;

    const record: OperationRecord = {
      id: this.nextId++,
      type,
      timestamp: new Date(),
      operatorName,
      operatorColor,
      beforeSnapshot: this.takeSnapshot(beforeNodes, beforeEdges, beforeLanes),
      afterSnapshot: this.takeSnapshot(afterNodes, afterEdges, afterLanes),
      description,
    };

    this.records.push(record);

    if (this.records.length > MAX_RECORDS) {
      this.records.shift();
    }
  }

  enterReplayMode(currentNodes: Node[], currentEdges: Edge[], currentLanes: Lane[]): void {
    if (this.records.length === 0) return;

    this.savedSnapshot = this.takeSnapshot(currentNodes, currentEdges, currentLanes);
    this.isReplayingSubject.next(true);
    this.currentFrameSubject.next(-1);
    this.isPlayingSubject.next(false);
  }

  exitReplayMode(): DiagramSnapshot | null {
    this.stopPlayback();
    this.isReplayingSubject.next(false);
    this.currentFrameSubject.next(-1);
    const snapshot = this.savedSnapshot;
    this.savedSnapshot = null;
    return snapshot;
  }

  getSnapshotAtFrame(frame: number): DiagramSnapshot {
    if (frame < 0) {
      return { nodes: [], edges: [], lanes: [] };
    }
    if (frame >= this.records.length) {
      frame = this.records.length - 1;
    }
    return JSON.parse(JSON.stringify(this.records[frame].afterSnapshot));
  }

  seekToFrame(frame: number): void {
    if (!this.isReplaying) return;
    const clampedFrame = Math.max(-1, Math.min(frame, this.records.length - 1));
    this.currentFrameSubject.next(clampedFrame);
  }

  startPlayback(): void {
    if (!this.isReplaying || this.records.length === 0) return;

    this.isPlayingSubject.next(true);

    if (this.currentFrame >= this.records.length - 1) {
      this.currentFrameSubject.next(-1);
    }

    this.scheduleNextFrame();
  }

  pausePlayback(): void {
    this.isPlayingSubject.next(false);
    if (this.playbackTimer) {
      clearTimeout(this.playbackTimer);
      this.playbackTimer = null;
    }
  }

  stopPlayback(): void {
    this.pausePlayback();
  }

  setPlaybackSpeed(speed: number): void {
    this.playbackSpeedSubject.next(speed);
    if (this.isPlaying) {
      this.pausePlayback();
      this.startPlayback();
    }
  }

  private scheduleNextFrame(): void {
    if (!this.isPlaying) return;

    const interval = 1000 / this.playbackSpeed;

    this.playbackTimer = setTimeout(() => {
      const nextFrame = this.currentFrame + 1;
      if (nextFrame >= this.records.length) {
        this.currentFrameSubject.next(this.records.length - 1);
        this.pausePlayback();
        return;
      } else {
        this.currentFrameSubject.next(nextFrame);
        this.scheduleNextFrame();
      }
    }, interval);
  }

  clearHistory(): void {
    this.records = [];
    this.nextId = 1;
  }
}
