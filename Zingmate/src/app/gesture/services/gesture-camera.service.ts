import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { GestureStatus } from '../models/gesture.model';

/**
 * GestureCameraService
 *
 * Responsible ONLY for webcam camera lifecycle management.
 * Provides the MediaStream and tracks FPS.
 */
@Injectable({
  providedIn: 'root'
})
export class GestureCameraService implements OnDestroy {
  private videoElement: HTMLVideoElement | null = null;
  private mediaStream: MediaStream | null = null;
  private animationFrameId?: number;
  private isRunning = false;

  // ─── Observables ───────────────────────────────────────────────────────────
  public status$ = new BehaviorSubject<GestureStatus>('idle');
  public fps$ = new BehaviorSubject<number>(0);

  // ─── FPS tracking ─────────────────────────────────────────────────────────
  private frameCount = 0;
  private lastFpsUpdate = 0;

  // ─── Frame callback (set by HandDetectionService) ─────────────────────────
  private frameCallback: (() => Promise<void>) | null = null;

  constructor() {}

  /**
   * Register a callback that will be invoked on every animation frame.
   * Used by HandDetectionService to process each video frame.
   */
  setFrameCallback(callback: () => Promise<void>): void {
    this.frameCallback = callback;
  }

  /**
   * Initialize the camera with a video element.
   */
  async initialize(video: HTMLVideoElement): Promise<void> {
    this.videoElement = video;
    this.status$.next('loading');

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          facingMode: 'user'
        }
      });

      this.videoElement.srcObject = this.mediaStream;
      await this.videoElement.play();
      this.status$.next('ready');
    } catch (err) {
      console.error('[GestureCameraService] Webcam access error:', err);
      this.status$.next('permission_denied');
      throw err;
    }
  }

  /**
   * Start the frame processing loop.
   */
  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.status$.next('running');
    this.lastFpsUpdate = performance.now();
    this.frameCount = 0;
    this.processFrame();
  }

  /**
   * Stop the camera and release all resources.
   */
  stop(): void {
    this.isRunning = false;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = undefined;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }

    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }

    this.fps$.next(0);
    this.status$.next('stopped');
  }

  /**
   * Check if video element is ready for processing.
   */
  isVideoReady(): boolean {
    return !!this.videoElement && this.videoElement.readyState >= 2;
  }

  /**
   * Get the current video element reference.
   */
  getVideoElement(): HTMLVideoElement | null {
    return this.videoElement;
  }

  // ─── Private ───────────────────────────────────────────────────────────────

  private async processFrame(): Promise<void> {
    if (!this.isRunning) return;

    try {
      if (this.frameCallback && this.isVideoReady()) {
        await this.frameCallback();
      }
    } catch (err) {
      console.error('[GestureCameraService] Frame processing error:', err);
    }

    // FPS calculation
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsUpdate >= 1000) {
      this.fps$.next(this.frameCount);
      this.frameCount = 0;
      this.lastFpsUpdate = now;
    }

    this.animationFrameId = requestAnimationFrame(() => this.processFrame());
  }

  ngOnDestroy(): void {
    this.stop();
  }
}
