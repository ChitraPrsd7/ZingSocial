import { Component, OnInit, TrackByFunction } from '@angular/core';
import { PostService } from '../../service/post.service';
import { Post } from '../../models/post.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { UserService, UserProfile, UserSummary } from '../../../users/user.service';
import { FriendService } from '../../../friendship/friend.service';
import { environment } from '../../../environment';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-feed',
  standalone: false,
  templateUrl: './feed.component.html',
  styleUrls: ['./feed.component.css']
})
export class FeedComponent implements OnInit {
  posts: Post[] = [];
  loading = false;
  currentUser: UserProfile | null = null;
  suggestedUsers: (UserSummary & { requestSent?: boolean })[] = [];
  sendingRequest: { [key: string]: boolean } = {};
  baseUrl = environment.baseUrl;
   showSearch = false;
  isLoggingOut = false;

  constructor(
    private postService: PostService,
    private userService: UserService,
    private friendService: FriendService,
    private snackBar: MatSnackBar,
    private router: Router,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadFeed();
    this.loadSuggestedUsers();
  }

  loadCurrentUser(): void {
    this.userService.getLoggedInUser().subscribe({
      next: (user) => this.currentUser = user,
      error: () => this.snackBar.open('Failed to load profile', 'OK', { duration: 3000 })
    });
  }

  loadFeed(): void {
    this.loading = true;
    this.postService.getFeed().subscribe({
      next: (res) => {
        this.posts = res.status === 'OK' ? res.data : [];
        this.loading = false;
      },
      error: () => {
        this.snackBar.open('Failed to load feed', 'OK', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  loadSuggestedUsers(): void {
    this.userService.getRecommendedUsers().subscribe({
      next: (users) => {
        this.suggestedUsers = users.slice(0, 5).map(u => ({
          ...u,
          requestSent: false
        }));
      },
      error: () => console.error('Failed to load suggestions')
    });
  }

  onPostCreated(newPost: Post): void {
    this.posts.unshift(newPost);
    this.snackBar.open('Post created! 🎉', 'OK', { duration: 3000 });
  }

  sendFriendRequest(userHandle: string): void {
    if (this.sendingRequest[userHandle]) return;
    this.sendingRequest[userHandle] = true;

    this.friendService.sendFriendRequest(userHandle).subscribe({
      next: () => {
        this.snackBar.open('Request sent!', 'OK', { duration: 3000 });
        const user = this.suggestedUsers.find(u => u.userHandle === userHandle);
        if (user) user.requestSent = true;
      },
      error: () => this.snackBar.open('Failed to send request', 'OK', { duration: 3000 }),
      complete: () => this.sendingRequest[userHandle] = false
    });
  }

  goToProfile(userId: string): void {
    this.router.navigate(['friends/profile', userId]);
  }

  trackByPostId: TrackByFunction<Post> = (index, post) => post.id;
  trackByUserId: TrackByFunction<any> = (index, user) => user.id;

logout(): void {
    if (this.isLoggingOut) return; // Prevent multiple clicks
    
    this.isLoggingOut = true;
    
    // Call the auth service logout which will set user offline in backend
    this.authService.logout().subscribe({
      next: () => {
        this.snackBar.open('Logged out successfully', 'Close', { 
          duration: 3000,
          panelClass: ['success-snackbar']
        });
        this.router.navigate(['/auth']);
      },
      error: () => {
        this.router.navigate(['/auth/login']);
      }
    });
  }
  getImageUrl(imagePath: string | null | undefined): string {
    if (!imagePath) return '/assets/default-avatar.png';
    if (imagePath.startsWith('http')) return imagePath;
    return `${environment.baseUrl}${imagePath.replace(/^\/[Uu]ploads\//, '/media/')}`;
  }
}