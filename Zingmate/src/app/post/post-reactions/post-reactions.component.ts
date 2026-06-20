import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Post, ReactionType } from '../models/post.model';

@Component({
  selector: 'app-post-reactions',
  standalone:false,
  templateUrl: './post-reactions.component.html',
  styleUrls: ['./post-reactions.component.css']
})
export class PostReactionsComponent {
  @Input() post!: Post;
  @Output() reactionSelected = new EventEmitter<ReactionType>();

  reactions: ReactionType[] = ['LIKE', 'LOVE', 'HAHA', 'WOW', 'SAD', 'ANGRY'];

  getReactionIcon(type: ReactionType): string {
    switch (type) {
      case 'LIKE': return '👍';
      case 'LOVE': return '❤️';
      case 'HAHA': return '😆';
      case 'WOW': return '😍';
      case 'SAD': return '😢';
      case 'ANGRY': return '😠';
    }
  }

  selectReaction(type: ReactionType): void {
    this.reactionSelected.emit(type);
  }

  getTotalReactions(): number {
    return Object.values(this.post.reactionCounts).reduce((sum, count) => sum + (count || 0), 0);
  }
}