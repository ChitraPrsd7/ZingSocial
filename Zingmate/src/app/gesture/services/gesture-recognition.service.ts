import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Subject, Subscription } from 'rxjs';
import { GestureLabel, GestureResult } from '../models/gesture.model';
import { HandDetectionService } from './hand-detection.service';

declare var tf: any;

/**
 * GestureRecognitionService
 *
 * Pure classification logic. Subscribes to raw landmarks from
 * HandDetectionService and emits confirmed, stable gestures.
 *
 * Supports CNN classification (if model is available) with
 * heuristic fallback.
 */
@Injectable({
  providedIn: 'root'
})
export class GestureRecognitionService implements OnDestroy {
  // ─── Configuration ─────────────────────────────────────────────────────────
  private confidenceThreshold = 0.75;
  private cooldownMs = 500;
  private readonly STABILITY_THRESHOLD = 3; // Consecutive identical frames required
  private readonly GESTURE_LABELS: GestureLabel[] = [
    'thumbs_up', 'closed_fist', 'point_up', 'wave'
  ];
  private readonly ONE_SHOT_GESTURES: GestureLabel[] = ['thumbs_up', 'wave'];

  // ─── Internal State ────────────────────────────────────────────────────────
  private model: any = null;
  private lastGestureTime = 0;
  private lastClassifiedGesture: GestureLabel = 'none';
  private stabilityCount = 0;
  private activeGesture: GestureLabel = 'none';
  private noneStabilityCount = 0;
  private subscription?: Subscription;

  // Wave detection: track wrist lateral movement
  private wristHistory: { x: number; time: number }[] = [];

  // ─── Observables ───────────────────────────────────────────────────────────

  /** Emits only confirmed, stable gestures (after frame verification + cooldown) */
  public gesture$ = new Subject<GestureResult>();

  /** Real-time debug info — emits every frame for the debug panel */
  public currentGesture$ = new BehaviorSubject<{ label: GestureLabel; confidence: number }>({
    label: 'none',
    confidence: 0
  });

  constructor(private handDetection: HandDetectionService) {}

  /**
   * Update recognition thresholds from user preferences.
   */
  setSettings(cooldown: number, threshold: number): void {
    this.cooldownMs = cooldown;
    this.confidenceThreshold = threshold;
  }

  /**
   * Initialize the recognition pipeline.
   * Optionally loads a TensorFlow.js CNN model for classification.
   */
  async initialize(): Promise<void> {
    // Attempt to load TF.js and CNN model
    try {
      await this.loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
      this.model = await tf.loadLayersModel('/assets/gesture-cnn-model/model.json');
      console.log('[GestureRecognition] CNN model loaded successfully.');
    } catch (err) {
      console.warn('[GestureRecognition] CNN model not available, using heuristic classifier.', err);
      this.model = null;
    }

    // Subscribe to landmarks from hand detection service
    this.subscription = this.handDetection.landmarks$.subscribe(
      landmarks => this.processLandmarks(landmarks)
    );

    // Reset state when hand disappears
    this.handDetection.handPresent$.subscribe(present => {
      if (!present) {
        this.resetState();
      }
    });
  }

  /**
   * Stop recognition and clean up.
   */
  stop(): void {
    this.subscription?.unsubscribe();
    this.subscription = undefined;
    this.resetState();
  }

  // ─── Core Pipeline ─────────────────────────────────────────────────────────

  private async processLandmarks(landmarks: any[]): Promise<void> {
    const handedness = this.handDetection.handedness$.value;
    const normalized = this.normalizeLandmarks(landmarks);

    // Classify
    let classification: { label: GestureLabel; confidence: number };

    if (this.model) {
      classification = await this.classifyWithCNN(normalized);
    } else {
      classification = this.classifyWithHeuristics(landmarks, handedness);
    }

    // Emit real-time debug info every frame
    this.currentGesture$.next(classification);

    // ─── Stability check: require N consecutive identical classifications ────
    if (classification.label !== 'none') {
      this.noneStabilityCount = 0;
      if (classification.label === this.lastClassifiedGesture) {
        this.stabilityCount++;
      } else {
        this.lastClassifiedGesture = classification.label;
        this.stabilityCount = 1;
      }
    } else {
      this.stabilityCount = 0;
      this.lastClassifiedGesture = 'none';
      
      this.noneStabilityCount++;
      if (this.noneStabilityCount >= this.STABILITY_THRESHOLD) {
        this.activeGesture = 'none';
      }
    }

    // ─── Gate: confidence + stability + different from activeGesture (one-shot only) + cooldown ────
    const now = Date.now();
    const isOneShot = this.ONE_SHOT_GESTURES.includes(classification.label);
    const passesOneShotGate = !isOneShot || (classification.label !== this.activeGesture);

    if (
      classification.label !== 'none' &&
      classification.confidence >= this.confidenceThreshold &&
      this.stabilityCount >= this.STABILITY_THRESHOLD &&
      passesOneShotGate &&
      (now - this.lastGestureTime >= this.cooldownMs)
    ) {
      this.lastGestureTime = now;
      this.stabilityCount = 0;
      this.activeGesture = classification.label;

      this.gesture$.next({
        gesture: classification.label,
        confidence: classification.confidence,
        landmarks: landmarks.map((l: any) => [l.x, l.y, l.z]),
        timestamp: now
      });
    }
  }

  // ─── Landmark Normalization ────────────────────────────────────────────────

  private normalizeLandmarks(landmarks: any[]): number[] {
    const wrist = landmarks[0];
    const features: number[] = [];

    // Translate to wrist origin
    const translated = landmarks.map(l => ({
      x: l.x - wrist.x,
      y: l.y - wrist.y,
      z: l.z - wrist.z
    }));

    // Scale normalization — divide by max distance from wrist
    let maxDist = 0;
    for (const l of translated) {
      const dist = Math.sqrt(l.x * l.x + l.y * l.y + l.z * l.z);
      if (dist > maxDist) maxDist = dist;
    }

    const scale = maxDist || 1;
    for (const l of translated) {
      features.push(l.x / scale, l.y / scale, l.z / scale);
    }

    return features; // 63-dimensional feature vector (21 landmarks × 3)
  }

  // ─── CNN Classification ────────────────────────────────────────────────────

  private async classifyWithCNN(features: number[]): Promise<{ label: GestureLabel; confidence: number }> {
    try {
      const input = tf.tensor2d([features], [1, 63]);
      const prediction = this.model.predict(input) as any;
      const probabilities = await prediction.data();
      input.dispose();
      prediction.dispose();

      const maxIdx = probabilities.indexOf(Math.max(...probabilities));
      return {
        label: this.GESTURE_LABELS[maxIdx] || 'none',
        confidence: probabilities[maxIdx]
      };
    } catch (e) {
      console.error('[GestureRecognition] CNN classification failed:', e);
      return { label: 'none', confidence: 0 };
    }
  }

  // ─── Heuristic Classification ──────────────────────────────────────────────

  private classifyWithHeuristics(
    landmarks: any[],
    handedness: string
  ): { label: GestureLabel; confidence: number } {
    const isRightHand = handedness === 'Right';

    // Finger extension helpers
    const isFingerExtended = (tipIdx: number, pipIdx: number): boolean => {
      return landmarks[tipIdx].y < landmarks[pipIdx].y;
    };

    // Thumb extension depends on hand side (mirrored camera)
    const thumbExtended = isRightHand
      ? landmarks[4].x < landmarks[3].x
      : landmarks[4].x > landmarks[3].x;

    const indexExtended = isFingerExtended(8, 6);
    const middleExtended = isFingerExtended(12, 10);
    const ringExtended = isFingerExtended(16, 14);
    const pinkyExtended = isFingerExtended(20, 18);

    // Robust curling metrics checking if tips are below MCPs
    const indexCurled = landmarks[8].y > landmarks[5].y;
    const middleCurled = landmarks[12].y > landmarks[9].y;
    const ringCurled = landmarks[16].y > landmarks[13].y;
    const pinkyCurled = landmarks[20].y > landmarks[17].y;
    const fingersProperlyCurled = indexCurled && middleCurled && ringCurled && pinkyCurled;

    // The thumb tip (4) must be higher (smaller y) than all other finger tips and knuckles
    const targetLandmarks = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
    const isThumbHighest = targetLandmarks.every(idx => landmarks[4].y < landmarks[idx].y);

    // ── 1. Thumbs Up ─────────────────────────────────────────────────────────
    // Thumb tip points upward, well above MCP of index, and is higher than all other fingers
    const thumbPointsUp =
      landmarks[4].y < landmarks[3].y &&
      landmarks[3].y < landmarks[2].y &&
      landmarks[4].y < landmarks[5].y;

    if (thumbPointsUp && fingersProperlyCurled && isThumbHighest) {
      return { label: 'thumbs_up', confidence: 0.95 };
    }

    // ── 3. Pointing directions (only index finger extended) ──────────────────
    if (indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
      const yDiff = landmarks[5].y - landmarks[8].y;  // tip vs MCP vertical offset

      // Pointing up: index tip is above index MCP and y diff is significant
      if (yDiff > 0.04) {
        return { label: 'point_up', confidence: 0.93 };
      }
    }

    // ── 4. Closed Fist ───────────────────────────────────────────────────────
    // All fingers properly curled, but thumb is NOT the highest (e.g. folded)
    if (!isThumbHighest && fingersProperlyCurled) {
      return { label: 'closed_fist', confidence: 0.93 };
    }

    // ── 5. Wave / Open Palm ──────────────────────────────────────────────────
    // All four fingers extended — then check for lateral wrist oscillation
    if (indexExtended && middleExtended && ringExtended && pinkyExtended) {
      const wristX = landmarks[0].x;
      const now = Date.now();
      this.wristHistory.push({ x: wristX, time: now });

      // Keep only the last 800ms of movement data
      this.wristHistory = this.wristHistory.filter(p => now - p.time < 800);

      if (this.wristHistory.length >= 4) {
        let directionChanges = 0;
        for (let i = 2; i < this.wristHistory.length; i++) {
          const prevDx = this.wristHistory[i - 1].x - this.wristHistory[i - 2].x;
          const currDx = this.wristHistory[i].x - this.wristHistory[i - 1].x;
          if (prevDx * currDx < 0 && Math.abs(currDx) > 0.003) {
            directionChanges++;
          }
        }

        if (directionChanges >= 2) {
          this.wristHistory = [];
          return { label: 'wave', confidence: 0.88 };
        }
      }

      // Open palm without wave motion — not a recognized gesture
      return { label: 'none', confidence: 0.5 };
    }

    return { label: 'none', confidence: 0 };
  }

  // ─── State Management ──────────────────────────────────────────────────────

  private resetState(): void {
    this.lastClassifiedGesture = 'none';
    this.stabilityCount = 0;
    this.activeGesture = 'none';
    this.noneStabilityCount = 0;
    this.wristHistory = [];
    this.currentGesture$.next({ label: 'none', confidence: 0 });
  }

  // ─── Utility ───────────────────────────────────────────────────────────────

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
