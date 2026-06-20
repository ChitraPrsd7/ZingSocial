import { animate, style, transition, trigger } from '@angular/animations';
import { Component, EventEmitter, HostBinding, Input, Output } from '@angular/core';

@Component({
  selector: 'app-swipe-card',
  standalone: false,
  templateUrl: './swipe-card.component.html',
  styleUrl: './swipe-card.component.css',
  animations: [
    trigger('swipeAnimation', [
      transition('void => left', [animate('300ms ease-out', style({ transform: 'translateX(-100vw)', opacity: 0 }))]),
      transition('void => right', [animate('300ms ease-out', style({ transform: 'translateX(100vw)', opacity: 0 }))])
    ])
  ]
})
export class SwipeCardComponent {
  @Input() user: any;
  @Output() like = new EventEmitter<any>();
  @Output() dislike = new EventEmitter<any>();
  @HostBinding('@swipeAnimation') state: 'left' | 'right' | null = null;

  likeUser() {
    this.state = 'right';
    setTimeout(() => {
      this.like.emit(this.user);
      this.state = null; // Reset animation state
    }, 300);
  }

  dislikeUser() {
    this.state = 'left';
    setTimeout(() => {
      this.dislike.emit(this.user);
      this.state = null; // Reset animation state
    }, 300);
  }

  onPanEnd(event: any) {
    if (event.deltaX > 100) this.likeUser();
    else if (event.deltaX < -100) this.dislikeUser();
  }

  getInitials(name: string): string {
    if (!name) return 'ZM';
    const parts = name.trim().split(/\s+/);
    if (parts.length > 1) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0] ? parts[0][0].toUpperCase() : 'ZM';
  }
}
