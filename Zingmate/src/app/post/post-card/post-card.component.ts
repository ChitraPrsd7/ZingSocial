import { Component, EventEmitter, Input, Output, OnInit, ChangeDetectorRef, HostListener } from '@angular/core';
import { Post, PostRequest, ReactionType, Comment, Visibility } from '../models/post.model';
import { PostService } from '../service/post.service';
import { UserService, UserProfile, UserSummary } from '../../users/user.service';
import { environment } from '../../environment';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

@Component({
  selector: 'app-post-card',
  standalone: false,
  templateUrl: './post-card.component.html',
  styleUrls: ['./post-card.component.css']
})
export class PostCardComponent implements OnInit {
  @Output() reactionSelected = new EventEmitter<ReactionType | null>();
  @Input() post: Post | null = null;
  @Input() isSharedPost: boolean = false;
  @Output() postUpdated = new EventEmitter<void>();
  @Output() postDeleted = new EventEmitter<void>();

  showComments = false;
  editing = false;
  editText = '';
  editVisibility: Visibility = 'PUBLIC';
  menuOpen = false;
  reactionMenuOpen = false;
  reactionMenuTimeout: any = null;
  currentUser: UserProfile | null = null;
  friends: UserSummary[] = [];
  showFullText = false;
  showShareModal = false;
  shareText = '';
  shareVisibility: Visibility = 'PUBLIC';
  searchTerm: string = '';
  searchResults: UserSummary[] = [];
  selectedTags: UserSummary[] = [];
  hashtags: string[] = [];
  hashtagsInput: string = '';

  reactionMap: { [key in ReactionType]: { emoji: string; label: string } } = {
    LIKE: { emoji: '👍', label: 'Like' },
    LOVE: { emoji: '❤️', label: 'Love' },
    HAHA: { emoji: '😂', label: 'Haha' },
    WOW: { emoji: '😮', label: 'Wow' },
    SAD: { emoji: '😢', label: 'Sad' },
    ANGRY: { emoji: '😡', label: 'Angry' }
  };

  constructor(
    private postService: PostService,
    private userService: UserService,
    private snackBar: MatSnackBar,
    private router: Router,
    private cd: ChangeDetectorRef
  ) {}

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.post-menu')) {
      this.menuOpen = false;
    }
  }

  ngOnInit(): void {
    this.userService.getLoggedInUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        this.userService.getFriends().subscribe({
          next: (friends) => {
            this.friends = friends;
            if (this.post) {
              this.editVisibility = this.post.visibility;
              this.editText = this.post.text || '';
              this.selectedTags = this.post.taggedUsers || [];
              this.hashtags = this.post.hashtags || [];
            }
          },
          error: () => {
            this.snackBar.open('Failed to load friends', 'OK', { duration: 3000 });
          }
        });
      },
      error: (err) => {
        this.snackBar.open('Failed to load user profile', 'OK', { duration: 3000 });
      }
    });
  }

  ngOnDestroy(): void {
    if (this.reactionMenuTimeout) {
      clearTimeout(this.reactionMenuTimeout);
    }
  }

  get isAuthor(): boolean {
    return this.post?.user?.id === this.currentUser?.id || false;
  }

  get isVisible(): boolean {
    if (!this.post || !this.currentUser) {
      return false;
    }
    const currentUserId = this.currentUser.id;
    const isSelf = this.post.user.id === currentUserId;
    const isFriend = this.friends.some(f => f.id === this.post!.user.id);
    const isTagged = this.post.taggedUsers?.some(user => user.id === currentUserId) || false;

    switch (this.post.visibility) {
      case 'PUBLIC':
        return true;
      case 'FRIENDS':
        return isSelf || isFriend || isTagged;
      case 'PRIVATE':
        return isSelf;
      default:
        return false;
    }
  }

  getEmoji(type: ReactionType): string {
    return this.reactionMap[type]?.emoji || '';
  }

  getReactionDisplay(type: ReactionType | null | undefined) {
    if (type === undefined || type === null) return { emoji: '👍', label: 'Like' };
    return this.reactionMap[type];
  }

  getTotalReactions(): number {
    return this.post ? Object.values(this.post.reactionCounts).reduce((sum, count) => sum + count, 0) : 0;
  }

  getSortedReactions() {
    return this.post ? (Object.keys(this.post.reactionCounts) as (keyof typeof this.post.reactionCounts)[])
      .map(key => ({ key, count: this.post!.reactionCounts[key] }))
      .filter(r => r.count > 0)
      .sort((a, b) => b.count - a.count) : [];
  }

  getReactorsDisplay(): string {
    if (!this.post) return '';
    const allReactors = Object.values(this.post.reactors).flat();
    const total = this.getTotalReactions();
    if (total === 0) return '';

    const currentUserId = this.currentUser?.id;
    const hasCurrentUserReacted = currentUserId ? allReactors.some(reactor => reactor.id === currentUserId) : false;

    let displayNames: string[] = [];
    if (hasCurrentUserReacted && this.currentUser) {
      displayNames.push('You');
      const otherReactor = currentUserId ? allReactors.find(reactor => reactor.id !== currentUserId) : undefined;
      if (otherReactor) {
        displayNames.push(otherReactor.displayName);
      }
    } else {
      displayNames = allReactors.slice(0, 2).map(reactor => reactor.displayName);
    }

    return `${displayNames.join(', ')}${total > displayNames.length ? ` and ${total - displayNames.length} more` : ''}`;
  }

  showReactors(): void {
    this.snackBar.open('View all reactors feature coming soon', 'OK', { duration: 2000 });
  }

  showShares(): void {
    this.snackBar.open('View shares feature coming soon', 'OK', { duration: 2000 });
  }

  // Show reaction picker on hover with delay
  onReactionButtonEnter(): void {
    if (this.reactionMenuTimeout) {
      clearTimeout(this.reactionMenuTimeout);
    }
    this.reactionMenuTimeout = setTimeout(() => {
      this.reactionMenuOpen = true;
      this.cd.detectChanges();
    }, 300);
  }

  // Hide reaction picker when leaving container
  onReactionButtonLeave(): void {
    if (this.reactionMenuTimeout) {
      clearTimeout(this.reactionMenuTimeout);
    }
    this.reactionMenuTimeout = setTimeout(() => {
      this.reactionMenuOpen = false;
      this.cd.detectChanges();
    }, 300);
  }

  // Quick reaction on click (toggle like)
  quickReaction(): void {
    if (this.reactionMenuOpen) {
      return; // Don't quick react if picker is open
    }
    this.react(this.post?.myReaction ? null : 'LIKE');
  }

  // React with specific type from picker
  reactWithType(type: ReactionType, event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    if (this.reactionMenuTimeout) {
      clearTimeout(this.reactionMenuTimeout);
    }
    this.reactionMenuOpen = false;
    this.react(type);
  }

  react(type: ReactionType | null): void {
    if (!this.post || !this.post.id || !this.currentUser) return;

    const post = this.post;
    const previousReaction = post.myReaction;
    const previousCounts = { ...post.reactionCounts };
    const previousReactors = { ...post.reactors };

    post.myReaction = type;
    if (previousReaction) {
      post.reactionCounts[previousReaction] = Math.max(0, (post.reactionCounts[previousReaction] || 0) - 1);
      if (post.reactors[previousReaction]) {
        post.reactors[previousReaction] = post.reactors[previousReaction]!.filter(
          reactor => reactor.id !== this.currentUser!.id
        );
      }
    }
    if (type) {
      post.reactionCounts[type] = (post.reactionCounts[type] || 0) + 1;
      if (!post.reactors[type]) {
        post.reactors[type] = [];
      }
      if (!post.reactors[type]!.some(reactor => reactor.id === this.currentUser!.id)) {
        post.reactors[type]!.push({
          id: this.currentUser.id,
          userHandle: this.currentUser.userHandle,
          displayName: this.currentUser.displayName || 'User',
          profilePicture: this.currentUser.profilePicture
        });
      }
    }

    this.cd.detectChanges();

    this.postService.reactToPost(post.id, type).subscribe({
      next: (res) => {
        if (res.status === 'OK' && res.data) {
          this.post = { ...res.data };
          this.cd.detectChanges();
        } else {
          post.myReaction = previousReaction;
          post.reactionCounts = previousCounts;
          post.reactors = previousReactors;
          this.cd.detectChanges();
        }
      },
      error: () => {
        post.myReaction = previousReaction;
        post.reactionCounts = previousCounts;
        post.reactors = previousReactors;
        this.snackBar.open('Failed to update reaction', 'OK', { duration: 3000 });
        this.cd.detectChanges();
      }
    });
  }

  startEdit(): void {
    if (this.isAuthor && this.post) {
      this.editing = true;
      this.editText = this.post.text || '';
      this.editVisibility = this.post.visibility;
      this.selectedTags = this.post.taggedUsers || [];
      this.hashtags = this.post.hashtags || [];
      this.menuOpen = false;
    }
  }

  cancelEdit(): void {
    this.editing = false;
    if (this.post) {
      this.selectedTags = this.post.taggedUsers || [];
      this.hashtags = this.post.hashtags || [];
    }
    this.hashtagsInput = '';
  }

  updatePost(): void {
    if (this.isAuthor && this.post && this.post.id) {
      const updatedPost: PostRequest = {
        text: this.editText,
        visibility: this.editVisibility,
        taggedUserHandles: this.selectedTags.map(user => user.userHandle),
        hashtags: this.hashtags
      };

      this.postService.updatePost(this.post.id, updatedPost).subscribe({
        next: res => {
          if (res.status === 'OK') {
            this.post = res.data;
            this.editing = false;
            this.postUpdated.emit();
            this.snackBar.open('Post updated successfully', 'OK', { duration: 3000 });
          } else {
            this.snackBar.open(res.message, 'OK', { duration: 3000 });
          }
          this.cd.detectChanges();
        },
        error: () => this.snackBar.open('Failed to update post', 'OK', { duration: 3000 })
      });
    }
  }

  deletePost(): void {
    if (this.isAuthor && this.post && this.post.id && confirm('Are you sure you want to delete this post?')) {
      this.postService.deletePost(this.post.id).subscribe({
        next: res => {
          if (res.status === 'OK') {
            this.postDeleted.emit();
            this.snackBar.open('Post deleted successfully', 'OK', { duration: 3000 });
          } else {
            this.snackBar.open(res.message, 'OK', { duration: 3000 });
          }
        },
        error: () => this.snackBar.open('Failed to delete post', 'OK', { duration: 3000 })
      });
    }
    this.menuOpen = false;
  }

  savePost(): void {
    this.snackBar.open('Save post feature coming soon', 'OK', { duration: 2000 });
    this.menuOpen = false;
  }

  toggleNotifications(): void {
    this.snackBar.open('Notification settings coming soon', 'OK', { duration: 2000 });
    this.menuOpen = false;
  }

  blockUser(): void {
    if (this.post && confirm(`Are you sure you want to block ${this.post.user.displayName}?`)) {
      this.snackBar.open('Block user feature coming soon', 'OK', { duration: 2000 });
    }
    this.menuOpen = false;
  }

  copyLink(): void {
    if (this.post && this.post.id) {
      const url = `${window.location.origin}/post/${this.post.id}`;
      navigator.clipboard.writeText(url).then(() => {
        this.snackBar.open('Link copied to clipboard', 'OK', { duration: 2000 });
      });
    }
    this.menuOpen = false;
  }

  reportPost(): void {
    this.snackBar.open('Report post feature coming soon', 'OK', { duration: 2000 });
    this.menuOpen = false;
  }

  openShareModal(): void {
    this.showShareModal = true;
    this.shareText = '';
    this.shareVisibility = 'PUBLIC';
    this.selectedTags = [];
    this.hashtags = [];
    this.hashtagsInput = '';
  }

  sharePost(): void {
    if (this.post && this.post.id) {
      const request: PostRequest = {
        text: this.shareText,
        visibility: this.shareVisibility,
        taggedUserHandles: this.selectedTags.map(user => user.userHandle),
        hashtags: this.hashtags
      };
      this.postService.sharePost(this.post.id, request).subscribe({
        next: res => {
          if (res.status === 'OK') {
            this.postUpdated.emit();
            this.showShareModal = false;
            this.snackBar.open('Post shared successfully', 'OK', { duration: 3000 });
          } else {
            this.snackBar.open(res.message, 'OK', { duration: 3000 });
          }
        },
        error: () => this.snackBar.open('Failed to share post', 'OK', { duration: 3000 })
      });
    }
  }

  cancelShare(): void {
    this.showShareModal = false;
    this.shareText = '';
    this.selectedTags = [];
    this.hashtags = [];
    this.hashtagsInput = '';
  }

  refreshPost(): void {
    if (this.post && this.post.id) {
      this.postService.getPost(this.post.id).subscribe({
        next: res => {
          if (res.status === 'OK') {
            this.post = res.data;
            this.cd.detectChanges();
          }
        },
        error: () => this.snackBar.open('Failed to refresh post', 'OK', { duration: 3000 })
      });
    }
  }

  getImageUrl(imagePath: string | null | undefined): string {
    if (!imagePath) return '/assets/default-avatar.png';
    if (imagePath.startsWith('http')) return imagePath;
    return `${environment.baseUrl}${imagePath.replace(/^\/[Uu]ploads\//, '/media/')}`;
  }

  toggleComments(): void {
    this.showComments = !this.showComments;
    if (this.showComments && this.post) {
      setTimeout(() => {
        const element = document.querySelector('.comments-section');
        element?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  }

  getVisibilityIcon(): string {
    return this.post ? this.getVisibilityIconForPost(this.post.visibility) : 'fas fa-question-circle';
  }

  private getVisibilityIconForPost(visibility: Visibility): string {
    switch (visibility) {
      case 'PUBLIC': return 'fas fa-globe';
      case 'FRIENDS': return 'fas fa-user-friends';
      case 'PRIVATE': return 'fas fa-lock';
      default: return 'fas fa-question-circle';
    }
  }

  getVisibilityText(): string {
    return this.post ? this.getVisibilityTextForPost(this.post.visibility) : 'Unknown';
  }

  private getVisibilityTextForPost(visibility: Visibility): string {
    switch (visibility) {
      case 'PUBLIC': return 'Public';
      case 'FRIENDS': return 'Friends';
      case 'PRIVATE': return 'Only me';
      default: return 'Unknown';
    }
  }

  toggleText(): void {
    this.showFullText = !this.showFullText;
  }

  navigateToHashtag(hashtag: string): void {
    if (hashtag) {
      const cleanHashtag = hashtag.replace(/^#/, '');
      this.router.navigate(['/hashtag', cleanHashtag]);
    }
  }
}