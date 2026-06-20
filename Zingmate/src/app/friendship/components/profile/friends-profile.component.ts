// FULL FILE: src/app/friendship/friends-profile.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, finalize, forkJoin, of, Subject, takeUntil, throwError } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';

import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { FriendService, FriendshipDto } from '../../friend.service';
import { ApiResponse, UserProfile, UserService, UserSummary } from '../../../users/user.service';
import { Post } from '../../../post/models/post.model';
import { PostService } from '../../../post/service/post.service';

@Component({
  selector: 'app-friends-profile',
  standalone: false,
  templateUrl: './friends-profile.component.html',
  styleUrls: ['./friends-profile.component.css']
})
export class FriendsProfileComponent implements OnInit, OnDestroy {
  user: UserProfile | null = null;
  friends: UserSummary[] = [];
  posts: Post[] = [];

  isLoading = false;
  postsLoading = false;
  activeTab = 0;
  hasMorePosts = true;
  currentPage = 0;
  postsPerPage = 10;

  // Friend relationship states
  isFriend = false;
  requestSent = false;
  hasIncomingRequest = false;
  incomingRequestId: string | null = null;
  outgoingRequestId: string | null = null;

  // Detect if viewing own profile
  isSelf = false;

  private destroy$ = new Subject<void>();

  constructor(
    private userService: UserService,
    private postService: PostService,
    private friendService: FriendService,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const userId = params.get('id');
      if (userId) {
        this.loadFriendProfile(userId);
      }
    });
    this.loadFriends();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadFriendProfile(userId: string): void {
    this.isLoading = true;

    // Load target user profile
    this.userService.getUserProfileById(userId).pipe(
      finalize(() => this.isLoading = false),
      catchError(error => {
        this.showError(error.message || 'Failed to load profile');
        return of(null);
      })
    ).subscribe(targetUser => {
      if (targetUser) {
        this.user = targetUser;

        // Check if this is current logged-in user
        this.userService.getLoggedInUser().pipe(takeUntil(this.destroy$)).subscribe(currentUser => {
          this.isSelf = currentUser.id === targetUser.id;
          this.loadFriendshipStatus();
          this.loadUserPosts();
        });
      }
    });
  }

  private loadFriends(): void {
    this.userService.getFriends().pipe(
      catchError(error => {
        this.showError(error.message || 'Failed to load friends');
        return of([]);
      })
    ).subscribe(friends => {
      this.friends = friends;
    });
  }

  loadUserPosts(loadMore: boolean = false): void {
    if (this.postsLoading || (!loadMore && this.posts.length > 0)) return;

    this.postsLoading = true;
    const userHandle = this.user?.userHandle;
    if (!userHandle) {
      this.postsLoading = false;
      this.showError('User handle not available');
      this.posts = [];
      return;
    }

    this.postService.getUserPosts(userHandle, this.currentPage, this.postsPerPage).pipe(
      catchError(error => {
        this.showError(error.message || 'Failed to load posts');
        this.posts = [];
        return throwError(() => error);
      }),
      finalize(() => {
        this.postsLoading = false;
      })
    ).subscribe((res: ApiResponse<Post[]>) => {
      if (res.status === 'OK') {
        const newPosts = res.data || [];
        this.posts = loadMore ? [...this.posts, ...newPosts] : newPosts;
        this.hasMorePosts = newPosts.length === this.postsPerPage;
        if (this.user) {
          this.user.postsCount = this.posts.length;
        }
      } else {
        this.posts = [];
        this.showError(res.message || 'Failed to load posts');
      }
    });
  }

  onLoadMorePosts(): void {
    this.currentPage++;
    this.loadUserPosts(true);
  }

  loadFriendshipStatus(): void {
    this.isFriend = false;
    this.requestSent = false;
    this.hasIncomingRequest = false;
    this.incomingRequestId = null;
    this.outgoingRequestId = null;

    forkJoin({
      friends: this.friendService.getFriends().pipe(catchError(() => of([]))),
      outgoing: this.friendService.getPendingOutgoingRequests().pipe(catchError(() => of([]))),
      incoming: this.friendService.getPendingIncomingRequests().pipe(catchError(() => of([])))
    }).pipe(takeUntil(this.destroy$)).subscribe(({ friends, outgoing, incoming }) => {
      this.isFriend = friends.some(f => f.status === 'ACCEPTED' && 
        (f.senderUserHandle === this.user?.userHandle || f.receiverUserHandle === this.user?.userHandle));

      if (this.isFriend) return;

      const outgoingReq = outgoing.find(o => o.receiverUserHandle === this.user?.userHandle);
      if (outgoingReq) {
        this.requestSent = true;
        this.outgoingRequestId = outgoingReq.id;
      }

      const incomingReq = incoming.find(i => i.senderUserHandle === this.user?.userHandle);
      if (incomingReq) {
        this.hasIncomingRequest = true;
        this.incomingRequestId = incomingReq.id;
      }
    });
  }

  addFriend(userHandle: string): void {
    if (this.isLoading) return;
    this.isLoading = true;
    this.friendService.sendFriendRequest(userHandle)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: () => {
          this.showSuccess('Friend request sent!');
          this.loadFriendshipStatus();
        },
        error: err => this.showError(err?.message || 'Failed to send friend request')
      });
  }

  cancelFriendRequest(requestId: string | null): void {
    if (!requestId || this.isLoading) return;
    this.isLoading = true;
    this.friendService.cancelFriendRequest(requestId)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: () => {
          this.showSuccess('Friend request canceled!');
          this.loadFriendshipStatus();
        },
        error: () => this.showError('Failed to cancel friend request')
      });
  }

  confirmFriendRequest(requestId: string | null): void {
    if (!requestId || this.isLoading) return;
    this.isLoading = true;
    this.friendService.acceptFriendRequest(requestId)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: () => {
          this.showSuccess('Friend request accepted!');
          if (this.user?.id) {
            this.loadFriendProfile(this.user.id);
          }
        },
        error: () => this.showError('Failed to accept friend request')
      });
  }

  unfriend(userHandle: string): void {
    if (this.isLoading) return;
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Unfriend User',
        message: `Are you sure you want to unfriend ${this.user?.firstName}?`,
        confirmText: 'Unfriend',
        cancelText: 'Cancel'
      }
    });

    dialogRef.afterClosed().pipe(takeUntil(this.destroy$)).subscribe(result => {
      if (result) {
        this.isLoading = true;
        this.friendService.unfriend(userHandle)
          .pipe(finalize(() => this.isLoading = false))
          .subscribe({
            next: () => {
              this.showSuccess('Unfriended user successfully');
              if (this.user?.id) {
                this.loadFriendProfile(this.user.id);
              }
            },
            error: () => this.showError('Failed to unfriend user')
          });
      }
    });
  }

  blockUser(userHandle: string): void {
    if (this.isLoading) return;
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Block User',
        message: `Are you sure you want to block ${this.user?.firstName}?`,
        confirmText: 'Block',
        cancelText: 'Cancel',
        isDanger: true
      }
    });

    dialogRef.afterClosed().pipe(takeUntil(this.destroy$)).subscribe(result => {
      if (result) {
        this.isLoading = true;
        this.friendService.blockUser(userHandle)
          .pipe(finalize(() => this.isLoading = false))
          .subscribe({
            next: () => {
              this.showSuccess('Blocked user successfully');
              setTimeout(() => this.router.navigate(['/friends']), 2000);
            },
            error: () => this.showError('Failed to block user')
          });
      }
    });
  }

  getImageUrl(path: string | null | undefined): string {
    if (!path) return '/assets/default-avatar.png';
    if (path.startsWith('http')) return path;
    return this.userService.getImageUrl(path) || '/assets/default-avatar.png';
  }

  getCoverImageUrl(path: string | null | undefined): string {
    if (!path) return '/assets/default-cover.png';
    if (path.startsWith('http')) return path;
    return this.userService.getImageUrl(path) || '/assets/default-cover.png';
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  }

  formatGender(gender: string | undefined): string {
    if (!gender) return '';
    switch (gender.toUpperCase()) {
      case 'MALE': return 'Male';
      case 'FEMALE': return 'Female';
      case 'OTHER': return 'Other';
      default: return gender;
    }
  }

  trackByPostId(_index: number, post: Post): string {
    return post.id;
  }

  onPostUpdated(): void {
    this.currentPage = 0;
    this.loadUserPosts();
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['success-snackbar']
    });
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['error-snackbar']
    });
  }
}