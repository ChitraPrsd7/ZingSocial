import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { GestureCameraService } from '../services/gesture-camera.service';
import { HandDetectionService } from '../services/hand-detection.service';
import { GestureRecognitionService } from '../services/gesture-recognition.service';
import { GestureActionService } from '../services/gesture-action.service';
import { GesturePreferencesService } from '../services/gesture-preferences.service';
import { Subscription } from 'rxjs';
import { GestureLabel, GESTURE_ACTION_MAP } from '../models/gesture.model';

@Component({
  selector: 'app-gesture-panel',
  standalone: false,
  templateUrl: './gesture-panel.component.html',
  styleUrls: ['./gesture-panel.component.css']
})
export class GesturePanelComponent implements OnInit, OnDestroy {
  @ViewChild('gestureVideo') videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('gestureCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  isEnabled = false;
  isExpanded = false;
  isLoading = false;
  status = 'idle';
  currentFps = 0;
  
  // Real-time classification
  currentGestureLabel: GestureLabel = 'none';
  currentConfidence = 0;
  
  // Last verified gesture/action details
  lastGesture = '';
  lastConfidence = 0;
  lastAction = '';
  
  handPresent = false;

  private subs: Subscription[] = [];

  constructor(
    private cameraService: GestureCameraService,
    private handDetectionService: HandDetectionService,
    private recognitionService: GestureRecognitionService,
    private actionService: GestureActionService,
    private prefService: GesturePreferencesService
  ) {}

  ngOnInit(): void {
    // 1. Subscribe to camera status changes
    this.subs.push(
      this.cameraService.status$.subscribe(s => {
        this.status = s;
        if (s === 'running') {
          this.isLoading = false;
          this.isEnabled = true;
        } else if (s === 'stopped' || s === 'idle') {
          this.isEnabled = false;
          this.isLoading = false;
        }
      })
    );

    // 2. Subscribe to FPS
    this.subs.push(
      this.cameraService.fps$.subscribe(fps => {
        this.currentFps = fps;
      })
    );

    // 3. Subscribe to real-time classification (for debug panel / overlay)
    this.subs.push(
      this.recognitionService.currentGesture$.subscribe(curr => {
        this.currentGestureLabel = curr.label;
        this.currentConfidence = curr.confidence;
      })
    );

    // 4. Subscribe to confirmed/stable gestures
    this.subs.push(
      this.recognitionService.gesture$.subscribe(res => {
        this.lastGesture = this.formatGestureLabel(res.gesture);
        this.lastConfidence = res.confidence;
        
        const actionMap = GESTURE_ACTION_MAP[res.gesture as keyof typeof GESTURE_ACTION_MAP];
        if (actionMap) {
          this.lastAction = `${actionMap.emoji} ${actionMap.label}`;
        }
      })
    );

    // 5. Subscribe to hand presence indicator
    this.subs.push(
      this.handDetectionService.handPresent$.subscribe(present => {
        this.handPresent = present;
      })
    );

    // 6. Fetch user preferences from backend database
    this.loadUserPreferences();
  }

  togglePanel(): void {
    this.isExpanded = !this.isExpanded;
  }

  private loadUserPreferences(): void {
    this.prefService.getPreferences().subscribe({
      next: (prefs) => {
        if (prefs) {
          this.recognitionService.setSettings(prefs.cooldownMs, prefs.confidenceThreshold);
          if (prefs.gestureEnabled) {
            // Auto start if user previously enabled it
            setTimeout(() => this.startSystem(), 500);
          }
        }
      },
      error: (err) => {
        console.warn('Could not load user gesture preferences, using app defaults.', err);
      }
    });
  }

  toggleSystem(): void {
    if (this.isEnabled) {
      this.stopSystem();
    } else {
      this.startSystem();
    }
  }

  private async startSystem(): Promise<void> {
    this.isLoading = true;
    try {
      // 1. Setup Camera Stream
      await this.cameraService.initialize(this.videoRef.nativeElement);
      
      // 2. Setup Hand Detection (loads MediaPipe scripts, configures callback)
      await this.handDetectionService.initialize(this.canvasRef.nativeElement);
      
      // 3. Setup Gesture Recognition (loads TF.js / CNN if available, sets up landmark processing)
      await this.recognitionService.initialize();
      
      // 4. Activate Actions (subscribes to recognized gestures)
      this.actionService.activate();
      
      // 5. Start camera frame loop
      this.cameraService.start();

      // Save preference state to database
      this.updateDatabaseState(true);
    } catch (e) {
      console.error('Failed to start ZingMate Gesture Assistant', e);
      this.stopSystem();
    } finally {
      this.isLoading = false;
    }
  }

  private stopSystem(): void {
    this.cameraService.stop();
    this.handDetectionService.stop();
    this.recognitionService.stop();
    this.actionService.deactivate();
    this.isEnabled = false;
    this.isLoading = false;
    this.lastGesture = '';
    this.lastConfidence = 0;
    this.lastAction = '';
    this.currentGestureLabel = 'none';
    this.currentConfidence = 0;
    this.handPresent = false;

    // Save preference state to database
    this.updateDatabaseState(false);
  }

  private updateDatabaseState(enabled: boolean): void {
    this.prefService.getPreferences().subscribe({
      next: (prefs) => {
        const payload = {
          ...prefs,
          gestureEnabled: enabled,
          confidenceThreshold: prefs.confidenceThreshold || 0.75,
          cooldownMs: prefs.cooldownMs || 500,
          scrollSpeed: prefs.scrollSpeed || 400,
          cameraResolution: prefs.cameraResolution || '640x480'
        };
        this.prefService.updatePreferences(payload).subscribe({
          error: (err) => console.warn('Could not save gesture preference update to backend database', err)
        });
      }
    });
  }

  getGestureEmoji(gesture: string): string {
    const map: Record<string, string> = {
      thumbs_up: '👍',
      peace_sign: '✌️',
      closed_fist: '✊',
      point_up: '☝️',
      point_right: '👉',
      point_left: '👈',
      wave: '👋',
      none: ''
    };
    return map[gesture] || '';
  }

  formatGestureLabel(gesture: string): string {
    if (!gesture || gesture === 'none') return 'None';
    return gesture
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  ngOnDestroy(): void {
    this.stopSystem();
    this.subs.forEach(s => s.unsubscribe());
  }
}
