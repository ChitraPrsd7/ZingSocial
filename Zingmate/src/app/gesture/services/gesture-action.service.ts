import { Injectable, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GestureRecognitionService } from './gesture-recognition.service';
import { GesturePreferencesService } from './gesture-preferences.service';
import { GestureLabel, GESTURE_ACTION_MAP } from '../models/gesture.model';

/**
 * GestureActionService
 *
 * Clean action dispatcher. Subscribes to confirmed gestures
 * from GestureRecognitionService and executes the mapped action.
 */
@Injectable({
  providedIn: 'root'
})
export class GestureActionService implements OnDestroy {
  private subscription?: Subscription;
  private lastAction = '';

  // Navigation cycle for point_right / point_left
  private readonly NAV_PATHS = ['/post', '/chat', '/user', '/friends'];

  constructor(
    private recognitionService: GestureRecognitionService,
    private prefService: GesturePreferencesService,
    private router: Router,
    private snackBar: MatSnackBar
  ) { }

  /**
   * Start listening for confirmed gestures and executing actions.
   */
  activate(): void {
    this.deactivate();
    this.subscription = this.recognitionService.gesture$.subscribe(result => {
      this.executeGesture(result.gesture, result.confidence);
    });
  }

  /**
   * Stop listening for gestures.
   */
  deactivate(): void {
    this.subscription?.unsubscribe();
    this.subscription = undefined;
    this.lastAction = '';
  }

  /**
   * Get the last executed action label.
   */
  getLastAction(): string {
    return this.lastAction;
  }

  // ─── Core Dispatcher ──────────────────────────────────────────────────────

  private executeGesture(gesture: GestureLabel, confidence: number): void {
    if (gesture === 'none') return;

    let actionTriggered = '';
    const url = this.router.url;

    if (url.includes('/clips')) {
      switch (gesture) {
        case 'closed_fist':
          this.triggerActionBtn('clip-next');
          actionTriggered = 'Next Video';
          break;
        case 'point_up':
          this.triggerActionBtn('clip-prev');
          actionTriggered = 'Previous Video';
          break;
        case 'thumbs_up':
          this.triggerActionBtn('clip-like');
          actionTriggered = 'Like Video';
          break;
        case 'wave':
          this.triggerActionBtn('clip-comments');
          actionTriggered = 'Open Comments';
          break;
      }
    } else {
      switch (gesture) {
        case 'thumbs_up':
          this.likeVisiblePost();
          actionTriggered = 'Like Post';
          break;
        case 'closed_fist':
          this.scrollFeed('down');
          actionTriggered = 'Scroll Down';
          break;
        case 'point_up':
          this.scrollFeed('up');
          actionTriggered = 'Scroll Up';
          break;
        case 'wave':
          this.openChat();
          actionTriggered = 'Open Chat';
          break;
      }
    }

    if (actionTriggered) {
      this.lastAction = actionTriggered;
      // feedback popup disabled for a clean UI
      this.triggerHaptic();
      this.logGesture(gesture, actionTriggered, confidence);
    }
  }

  /**
   * Helper to trigger action buttons based on data-action attribute.
   */
  private triggerActionBtn(actionName: string): void {
    const btn = document.querySelector(`[data-action="${actionName}"]`) as HTMLElement;
    if (btn) {
      btn.click();
    }
  }

  // ─── Action Implementations ────────────────────────────────────────────────

  /**
   * Like the most visible post card using data-action attribute.
   */
  private likeVisiblePost(): void {
    const card = this.getVisiblePostCard();
    if (!card) return;

    const likeBtn = card.querySelector('[data-action="like"]') as HTMLElement;
    if (likeBtn) {
      likeBtn.click();
    }
  }

  /**
   * Open comments on the most visible post card using data-action attribute.
   */
  private openComments(): void {
    const card = this.getVisiblePostCard();
    if (!card) return;

    const commentBtn = card.querySelector('[data-action="comment"]') as HTMLElement;
    if (commentBtn) {
      commentBtn.click();
    }
  }

  /**
   * Scroll the feed container.
   * Priority: .feed-main → mat-sidenav-content → window
   */
  private scrollFeed(direction: 'up' | 'down'): void {
    const amount = direction === 'down' ? 400 : -400;

    const scrollContainer =
      document.querySelector('.feed-main') as HTMLElement ||
      document.querySelector('mat-sidenav-content') as HTMLElement;

    if (scrollContainer) {
      scrollContainer.scrollBy({ top: amount, behavior: 'smooth' });
    } else {
      window.scrollTo({
        top: window.scrollY + amount,
        behavior: 'smooth'
      });
    }
  }

  /**
   * Navigate to the next page in the cycle.
   */
  private navigateNext(): void {
    const currentPath = this.router.url;
    let nextIdx = 0;

    for (let i = 0; i < this.NAV_PATHS.length; i++) {
      if (currentPath.startsWith(this.NAV_PATHS[i])) {
        nextIdx = (i + 1) % this.NAV_PATHS.length;
        break;
      }
    }

    this.router.navigate([this.NAV_PATHS[nextIdx]]);
  }

  /**
   * Navigate to the previous page in the cycle.
   */
  private navigatePrev(): void {
    const currentPath = this.router.url;
    let prevIdx = this.NAV_PATHS.length - 1;

    for (let i = 0; i < this.NAV_PATHS.length; i++) {
      if (currentPath.startsWith(this.NAV_PATHS[i])) {
        prevIdx = (i - 1 + this.NAV_PATHS.length) % this.NAV_PATHS.length;
        break;
      }
    }

    this.router.navigate([this.NAV_PATHS[prevIdx]]);
  }

  /**
   * Open the chat page.
   */
  private openChat(): void {
    this.router.navigate(['/chat']);
  }

  // ─── Visible Post Detection ────────────────────────────────────────────────

  /**
   * Find the most visible post card in the viewport.
   * Returns the card with the highest viewport intersection (≥30% visible).
   */
  private getVisiblePostCard(): Element | null {
    const cards = Array.from(document.querySelectorAll('.post-card'));
    if (cards.length === 0) return null;

    const scrollContainer = document.querySelector('.feed-main');
    const containerTop = scrollContainer?.getBoundingClientRect().top ?? 0;
    const containerBottom = scrollContainer?.getBoundingClientRect().bottom ?? window.innerHeight;

    let bestCard: Element | null = null;
    let bestVisibility = 0;

    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      const visibleTop = Math.max(rect.top, containerTop);
      const visibleBottom = Math.min(rect.bottom, containerBottom);
      const visibleHeight = Math.max(0, visibleBottom - visibleTop);
      const visibility = rect.height > 0 ? visibleHeight / rect.height : 0;

      if (visibility > bestVisibility && visibility >= 0.3) {
        bestVisibility = visibility;
        bestCard = card;
      }
    }

    return bestCard;
  }

  // ─── Feedback ──────────────────────────────────────────────────────────────

  private showFeedback(gesture: GestureLabel, action: string): void {
    const gestureInfo = GESTURE_ACTION_MAP[gesture as keyof typeof GESTURE_ACTION_MAP];
    const emoji = gestureInfo?.emoji || '🤚';
    const label = gestureInfo?.label || action;

    this.snackBar.open(`${emoji} ${label}`, 'OK', {
      duration: 1500,
      horizontalPosition: 'right',
      verticalPosition: 'bottom',
      panelClass: ['gesture-toast']
    });
  }

  /**
   * Trigger haptic feedback if the browser supports it.
   */
  private triggerHaptic(): void {
    try {
      if ('vibrate' in navigator) {
        navigator.vibrate(50);
      }
    } catch {
      // Haptic not supported — silently ignore
    }
  }

  /**
   * Log gesture event to backend for analytics.
   */
  private logGesture(gesture: GestureLabel, action: string, confidence: number): void {
    this.prefService.logGesture({
      gestureType: gesture,
      actionTriggered: action,
      confidenceScore: confidence,
      pageContext: this.router.url
    }).subscribe({
      error: (err) => console.warn('[GestureAction] Failed to log gesture event', err)
    });
  }

  ngOnDestroy(): void {
    this.deactivate();
  }
}
