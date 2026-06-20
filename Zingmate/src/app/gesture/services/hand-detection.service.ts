import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';
import { GestureCameraService } from './gesture-camera.service';

declare var Hands: any;

/**
 * HandDetectionService
 *
 * Handles MediaPipe Hands integration.
 * Emits raw hand landmarks and draws skeleton overlay on canvas.
 */
@Injectable({
  providedIn: 'root'
})
export class HandDetectionService implements OnDestroy {
  private hands: any;
  private canvasElement: HTMLCanvasElement | null = null;
  private isInitialized = false;

  // ─── Observables ───────────────────────────────────────────────────────────
  public landmarks$ = new Subject<any[]>();
  public handPresent$ = new BehaviorSubject<boolean>(false);
  public handedness$ = new BehaviorSubject<string>('Right');

  constructor(private cameraService: GestureCameraService) {}

  /**
   * Initialize MediaPipe Hands and wire the frame callback.
   */
  async initialize(canvas: HTMLCanvasElement): Promise<void> {
    this.canvasElement = canvas;

    // Load MediaPipe Hands script
    await this.loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js');

    // Create Hands instance
    this.hands = new Hands({
      locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    this.hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.5
    });

    this.hands.onResults((results: any) => this.onResults(results));

    // Register frame callback with camera service
    this.cameraService.setFrameCallback(async () => {
      const video = this.cameraService.getVideoElement();
      if (video && this.hands) {
        await this.hands.send({ image: video });
      }
    });

    this.isInitialized = true;
  }

  /**
   * Cleanup resources.
   */
  stop(): void {
    this.handPresent$.next(false);
    this.isInitialized = false;
  }

  // ─── Private ───────────────────────────────────────────────────────────────

  private onResults(results: any): void {
    this.drawHandLandmarks(results);

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      // Hand disappeared — immediately signal absence
      if (this.handPresent$.value) {
        this.handPresent$.next(false);
      }
      return;
    }

    // Hand is present
    if (!this.handPresent$.value) {
      this.handPresent$.next(true);
    }

    const landmarks = results.multiHandLandmarks[0];
    const handedness = results.multiHandedness?.[0]?.label || 'Right';
    this.handedness$.next(handedness);

    // Emit raw landmarks for recognition service
    this.landmarks$.next(landmarks);
  }

  private drawHandLandmarks(results: any): void {
    const ctx = this.canvasElement?.getContext('2d');
    if (!ctx || !this.canvasElement) return;

    const w = this.canvasElement.width;
    const h = this.canvasElement.height;
    ctx.clearRect(0, 0, w, h);

    if (!results.multiHandLandmarks) return;

    for (const landmarks of results.multiHandLandmarks) {
      // Draw finger connections
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;

      // Finger connection paths
      const fingerPaths = [
        [0, 1, 2, 3, 4],       // Thumb
        [0, 5, 6, 7, 8],       // Index
        [0, 9, 10, 11, 12],    // Middle (via wrist)
        [0, 13, 14, 15, 16],   // Ring (via wrist)
        [0, 17, 18, 19, 20],   // Pinky (via wrist)
        [5, 9, 13, 17]         // Palm base connections
      ];

      for (const path of fingerPaths) {
        ctx.beginPath();
        ctx.moveTo(landmarks[path[0]].x * w, landmarks[path[0]].y * h);
        for (let i = 1; i < path.length; i++) {
          ctx.lineTo(landmarks[path[i]].x * w, landmarks[path[i]].y * h);
        }
        ctx.stroke();
      }

      // Draw joint points
      for (const lm of landmarks) {
        ctx.fillStyle = '#6366f1';
        ctx.beginPath();
        ctx.arc(lm.x * w, lm.y * h, 4, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }

  private loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = (e) => reject(e);
      document.head.appendChild(script);
    });
  }

  ngOnDestroy(): void {
    this.stop();
  }
}
