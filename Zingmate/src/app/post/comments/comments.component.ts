import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Comment, ReactionType } from '../models/post.model';
import { UserService, UserSummary, UserProfile } from '../../users/user.service';
import { PostService } from '../service/post.service';
import { environment } from '../../environment';

@Component({
  selector: 'app-comments',
  standalone: false,
  templateUrl: './comments.component.html',
  styleUrls: ['./comments.component.css']
})
export class CommentsComponent implements OnInit {
  @Input() postId!: string;
  @Input() comments: Comment[] = [];
  @Input() reactors: { [key in ReactionType]?: UserSummary[] } = {};
  @Output() commentAdded = new EventEmitter<void>();

  commentControl = new FormControl('', [Validators.required, Validators.maxLength(1000)]);
  editControls: { [key: string]: FormControl } = {};
  loading = false;
  replyingTo: string | null = null;
  replyingToUser: string | null = null;
  editingComment: string | null = null;
  currentUser: UserProfile | null = null;

  constructor(
    private postService: PostService,
    private userService: UserService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadCurrentUser();
    this.initializeComments();
  }

  loadCurrentUser(): void {
    this.userService.getLoggedInUser().subscribe({
      next: (user: UserProfile) => {
        this.currentUser = user;
      },
      error: (err) => {
        console.error('Failed to load user profile:', err);
        this.snackBar.open('Failed to load user profile', 'OK', { duration: 3000 });
      }
    });
  }

  initializeComments(): void {
    if (this.comments && this.comments.length > 0) {
      this.comments.forEach(comment => {
        comment.showReplies = false;
        comment.replies = comment.replies || [];
      });
    }
  }

  submitComment(parentCommentId?: string): void {
    if (this.commentControl.invalid) {
      this.snackBar.open('Comment cannot be empty', 'OK', { duration: 3000 });
      return;
    }

    const text = this.commentControl.value!;
    this.loading = true;

    this.postService.commentOnPost(this.postId, text, parentCommentId).subscribe({
      next: (response) => {
        if (response.status === 'OK') {
          this.commentAdded.emit();
          this.commentControl.reset();
          this.replyingTo = null;
          this.replyingToUser = null;
          this.snackBar.open(parentCommentId ? 'Reply added' : 'Comment added', 'OK', { duration: 3000 });
        } else {
          this.snackBar.open(response.message, 'OK', { duration: 3000 });
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to submit comment:', err);
        this.snackBar.open(`Failed to submit: ${err.error?.message || err.message}`, 'OK', { duration: 4000 });
        this.loading = false;
      }
    });
  }

  startReply(commentId: string, userName: string, userId: string): void {
    if (!this.currentUser) {
      this.snackBar.open('Please log in to reply', 'OK', { duration: 3000 });
      return;
    }

    if (userId === this.currentUser.id) {
      this.snackBar.open('You cannot reply to your own comment.', 'OK', { duration: 3000 });
      return;
    }

    this.replyingTo = commentId;
    this.replyingToUser = userName;
    this.commentControl.reset();
    this.editingComment = null;
  }

  cancelReply(): void {
    this.replyingTo = null;
    this.replyingToUser = null;
    this.commentControl.reset();
  }

  startEdit(comment: Comment): void {
    if (!comment || !comment.id) {
      this.snackBar.open('Invalid comment', 'OK', { duration: 3000 });
      return;
    }

    this.editingComment = comment.id;
    this.editControls[comment.id] = new FormControl(comment.text, [
      Validators.required,
      Validators.maxLength(1000)
    ]);
    this.replyingTo = null;
    this.replyingToUser = null;
  }

  saveEdit(commentId: string): void {
    if (!this.editControls[commentId] || this.editControls[commentId].invalid) {
      this.snackBar.open('Comment cannot be empty', 'OK', { duration: 3000 });
      return;
    }

    this.loading = true;
    const text = this.editControls[commentId].value!;

    this.postService.editComment(commentId, text).subscribe({
      next: (response) => {
        if (response.status === 'OK') {
          this.commentAdded.emit();
          this.editingComment = null;
          delete this.editControls[commentId];
          this.snackBar.open('Comment updated', 'OK', { duration: 3000 });
        } else {
          this.snackBar.open(response.message, 'OK', { duration: 3000 });
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to update comment:', err);
        this.snackBar.open('Failed to update comment', 'OK', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  cancelEdit(): void {
    if (this.editingComment) {
      delete this.editControls[this.editingComment];
    }
    this.editingComment = null;
  }

  deleteComment(commentId: string): void {
    if (!commentId) {
      this.snackBar.open('Invalid comment', 'OK', { duration: 3000 });
      return;
    }

    if (!confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    this.loading = true;
    this.postService.deleteComment(commentId).subscribe({
      next: (response) => {
        if (response.status === 'OK') {
          this.commentAdded.emit();
          this.snackBar.open('Comment deleted', 'OK', { duration: 3000 });
        } else {
          this.snackBar.open(response.message, 'OK', { duration: 3000 });
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to delete comment:', err);
        this.snackBar.open('Failed to delete comment', 'OK', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  toggleReplies(comment: Comment): void {
    if (!comment || !comment.id) {
      return;
    }

    comment.showReplies = !comment.showReplies;
    
    if (comment.showReplies && (!comment.replies || comment.replies.length === 0)) {
      this.loading = true;
      this.postService.getCommentReplies(comment.id).subscribe({
        next: (response) => {
          if (response.status === 'OK') {
            comment.replies = response.data || [];
          } else {
            this.snackBar.open(response.message, 'OK', { duration: 3000 });
          }
          this.loading = false;
        },
        error: (err) => {
          console.error('Failed to load replies:', err);
          this.snackBar.open('Failed to load replies', 'OK', { duration: 3000 });
          this.loading = false;
        }
      });
    }
  }

  getImageUrl(imagePath: string | null | undefined): string {
    if (!imagePath) {
      return 'assets/default-avatar.png';
    }
    if (imagePath.startsWith('http')) {
      return imagePath;
    }
    const correctedPath = imagePath.replace(/^\/[Uu]ploads\//, '/media/');
    return `${environment.baseUrl}${correctedPath}`;
  }

  onCommentFocus(): void {
    // Scroll comment input into view if needed
    setTimeout(() => {
      const commentInput = document.querySelector('.comment-input') as HTMLElement;
      if (commentInput) {
        commentInput.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 100);
  }

  // Fixed: Properly typed KeyboardEvent handlers
  onCommentKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && event.ctrlKey) {
      event.preventDefault();
      this.submitComment();
    }
  }

  onReplyKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && event.ctrlKey) {
      event.preventDefault();
      if (this.replyingTo) {
        this.submitComment(this.replyingTo);
      }
    }
  }

  getReactionSummary(): string {
    if (!this.reactors) {
      return '';
    }
    const allReactors = Object.values(this.reactors).flat();
    if (allReactors.length === 0) {
      return '';
    }
    if (allReactors.length === 1) {
      return `${allReactors[0].displayName} reacted`;
    }
    if (allReactors.length === 2) {
      return `${allReactors[0].displayName} and ${allReactors[1].displayName} reacted`;
    }
    return `${allReactors[0].displayName} and ${allReactors.length - 1} others reacted`;
  }
}