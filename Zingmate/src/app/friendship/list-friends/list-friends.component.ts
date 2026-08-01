import { Component, OnInit, ChangeDetectorRef, HostListener, OnDestroy } from '@angular/core';
import { FriendService } from '../friend.service';
import { UserService, UserProfile, UserSummary } from '../../users/user.service';
import { environment } from '../../environment';
import { Router, NavigationEnd } from '@angular/router';
import { forkJoin, Subject, interval } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';
import { HttpErrorResponse } from '@angular/common/http';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ConfirmDialogComponent, ConfirmDialogData } from '../components/confirm-dialog/confirm-dialog.component';

interface FriendshipDto {
  id: string;
  senderId: string;
  senderDisplayName: string;
  senderUserHandle: string;
  senderProfilePicture: string | null;
  receiverId: string;
  receiverDisplayName: string;
  receiverUserHandle: string;
  receiverProfilePicture: string | null;
  status: 'PENDING' | 'ACCEPTED';
  createdAt: string;
  ago: string;
  mutualFriends?: UserSummary[];
  mutualFriendCount?: number;
  friendCount?: number;
  online?: boolean;
  lastSeen?: string;
}

interface LoadDataResult {
  friends: FriendshipDto[];
  incoming: FriendshipDto[];
  outgoing: FriendshipDto[];
  recommended: UserSummary[];
}

@Component({
  selector: 'app-list-friends',
  standalone: false,
  templateUrl: './list-friends.component.html',
  styleUrls: ['./list-friends.component.css']
})
export class ListFriendsComponent implements OnInit, OnDestroy {
  friends: FriendshipDto[] = [];
  incomingRequests: FriendshipDto[] = [];
  outgoingRequests: FriendshipDto[] = [];

  nearbyUsers: UserSummary[] = [];
  mutualSuggestions: UserSummary[] = [];

  errorMessage: string | null = null;
  successMessage: string | null = null;
  loading = false;
  actionLoading: { [key: string]: boolean } = {};
  currentUserId: string | null = null;
  currentUserFriendCount = 0;
  hasRecentLocationChange = false;

  hiddenSuggestions: string[] = [];
  currentView: 'sidebar' | 'requests' | 'all' | 'dashboard' = 'sidebar';
  isMobileSidebar = false;
  showSidebar = false;

  selectedUserId: string | null = null;
  selectedUser: UserProfile | null = null;

  private destroy$ = new Subject<void>();
  private refreshInterval$ = interval(30000); // Refresh every 30 seconds

  constructor(
    private friendService: FriendService,
    private userService: UserService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd), takeUntil(this.destroy$))
      .subscribe((event: NavigationEnd) => {
        const url = event.urlAfterRedirects;
        if (url.includes('/requests')) this.currentView = 'requests';
        else if (url.includes('/list-users')) this.currentView = 'all';
        else if (url.includes('/dashboard')) this.currentView = 'dashboard';
        else this.currentView = 'sidebar';
      });
  }

  @HostListener('window:resize')
  onResize() {
    this.checkMobileView();
  }

  ngOnInit(): void {
    this.currentUserId = localStorage.getItem('userId');
    this.hiddenSuggestions = JSON.parse(localStorage.getItem('hiddenSuggestions') || '[]');
    this.checkMobileView();
    this.checkLocationAndLoad();
    
    // Auto-refresh data every 30 seconds to update online status
    this.refreshInterval$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.refreshData());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  checkMobileView(): void {
    this.isMobileSidebar = window.innerWidth <= 768;
    this.showSidebar = !this.isMobileSidebar;
  }

  toggleSidebar(): void {
    this.showSidebar = !this.showSidebar;
  }

  checkLocationAndLoad(): void {
    const locationAsked = localStorage.getItem('locationPermissionAsked');
    
    this.userService.getLoggedInUser().subscribe({
      next: (user) => {
        this.currentUserFriendCount = user.friendCount || 0;
        this.hasRecentLocationChange = user.hasRecentLocationChange === true;
        
        if (this.currentUserFriendCount === 0 && !locationAsked) {
          this.requestLocationPermission();
        } else {
          this.loadData();
        }
      },
      error: () => {
        this.loadData();
      }
    });
  }

  requestLocationPermission(): void {
    if (!navigator.geolocation) {
      console.warn('Geolocation not supported');
      localStorage.setItem('locationPermissionAsked', 'true');
      this.loadData();
      return;
    }

    this.snackBar.open('Enable location to find friends nearby!', 'Allow', {
      duration: 10000,
      panelClass: ['info-snackbar']
    }).onAction().subscribe(() => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          this.userService.updateUserLocation(latitude, longitude).subscribe({
            next: () => {
              localStorage.setItem('locationPermissionAsked', 'true');
              this.snackBar.open('Location enabled! Finding nearby friends...', 'Close', {
                duration: 3000,
                panelClass: ['success-snackbar']
              });
              this.loadData();
            },
            error: () => {
              localStorage.setItem('locationPermissionAsked', 'true');
              this.loadData();
            }
          });
        },
        (error) => {
          console.warn('Location denied:', error.message);
          localStorage.setItem('locationPermissionAsked', 'true');
          this.snackBar.open('Location denied. Showing mutual friends only.', 'Close', {
            duration: 3000
          });
          this.loadData();
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });

    setTimeout(() => {
      if (!localStorage.getItem('locationPermissionAsked')) {
        localStorage.setItem('locationPermissionAsked', 'true');
        this.loadData();
      }
    }, 10000);
  }

  getImageUrl(imagePath: string | null | undefined): string {
    if (!imagePath) return '/assets/default-avatar.png';
    if (imagePath.startsWith('http')) return imagePath;
    return `${environment.baseUrl}${imagePath.replace(/^\/[Uu]ploads\//, '/media/')}`;
  }

  loadData(): void {
    this.loading = true;
    this.errorMessage = null;
    this.successMessage = null;

    forkJoin({
      friends: this.friendService.getFriends(),
      incoming: this.friendService.getPendingIncomingRequests(),
      outgoing: this.friendService.getPendingOutgoingRequests(),
      recommended: this.userService.getRecommendedUsers(),
      currentUser: this.userService.getLoggedInUser()
    }).subscribe({
      next: (results: LoadDataResult & { currentUser: UserProfile }) => {
        this.currentUserFriendCount = results.currentUser.friendCount || 0;
        this.hasRecentLocationChange = results.currentUser.hasRecentLocationChange === true;

        this.friends = results.friends
          .filter(f => f.status === 'ACCEPTED')
          .map(f => ({
            ...f,
            senderProfilePicture: this.getImageUrl(f.senderProfilePicture),
            receiverProfilePicture: this.getImageUrl(f.receiverProfilePicture),
            friendCount: f.friendCount ?? 0
          }));

        this.incomingRequests = results.incoming
          .filter(r => r.status === 'PENDING')
          .map(r => ({
            ...r,
            senderProfilePicture: this.getImageUrl(r.senderProfilePicture),
            receiverProfilePicture: this.getImageUrl(r.receiverProfilePicture),
            friendCount: r.friendCount ?? 0
          }));

        this.outgoingRequests = results.outgoing
          .filter(r => r.status === 'PENDING')
          .map(r => ({
            ...r,
            senderProfilePicture: this.getImageUrl(r.senderProfilePicture),
            receiverProfilePicture: this.getImageUrl(r.receiverProfilePicture)
          }));

        const allRecommended = results.recommended
          .filter(user => 
            user.id !== this.currentUserId && 
            !this.hiddenSuggestions.includes(user.userHandle)
          )
          .map(user => ({
            ...user,
            profilePictureUrl: this.getImageUrl(user.profilePicture),
            isFriend: false,
            requestSent: false,
            hasIncomingRequest: false,
            mutualFriends: user.mutualFriends || [],
            mutualFriendCount: user.mutualFriendCount || 0,
            distance: user.distance || undefined,
            online: user.online || false,
            lastSeen: user.lastSeen || undefined
          }));

        const nearby = allRecommended.filter(u => u.distance !== undefined && u.distance <= 100);
        const mutualOnly = allRecommended.filter(u => !nearby.some(n => n.id === u.id));

        // Apply recommendation rules based on friend count
        if (this.currentUserFriendCount >= 15) {
          this.nearbyUsers = []; // No location-based for 15+ friends
        } else if (this.hasRecentLocationChange) {
          this.nearbyUsers = nearby.sort((a, b) => (a.distance || 0) - (b.distance || 0)).slice(0, 5);
        } else {
          this.nearbyUsers = nearby.sort((a, b) => (a.distance || 0) - (b.distance || 0)).slice(0, 12);
        }

        this.mutualSuggestions = mutualOnly.slice(0, 20);

        this.updateFriendStatus();
        this.filterOutFriends();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => this.handleError(error)
    });
  }

  refreshData(): void {
    // Silent refresh without loading indicator
    forkJoin({
      friends: this.friendService.getFriends(),
      recommended: this.userService.getRecommendedUsers()
    }).subscribe({
      next: (results) => {
        // Update online status for existing users
        this.friends.forEach(friend => {
          const updated = results.friends.find(f => f.id === friend.id);
          if (updated) {
            friend.online = updated.online;
            friend.lastSeen = updated.lastSeen;
          }
        });

        // Update recommended users
        const allRecommended = results.recommended.filter(user => 
          user.id !== this.currentUserId && 
          !this.hiddenSuggestions.includes(user.userHandle)
        );

        this.nearbyUsers.forEach(user => {
          const updated = allRecommended.find(u => u.id === user.id);
          if (updated) {
            user.online = updated.online;
            user.lastSeen = updated.lastSeen;
          }
        });

        this.mutualSuggestions.forEach(user => {
          const updated = allRecommended.find(u => u.id === user.id);
          if (updated) {
            user.online = updated.online;
            user.lastSeen = updated.lastSeen;
          }
        });

        this.cdr.detectChanges();
      },
      error: () => {
        // Silent fail on refresh
      }
    });
  }

  updateFriendStatus(): void {
    if (!this.currentUserId) return;

    const friendHandles = this.friends.map(f =>
      f.senderId === this.currentUserId ? f.receiverUserHandle : f.senderUserHandle
    );

    const outgoingHandles = this.outgoingRequests.map(r => r.receiverUserHandle);
    const incomingHandles = this.incomingRequests.map(r => r.senderUserHandle);

    [...this.nearbyUsers, ...this.mutualSuggestions].forEach(user => {
      user.isFriend = friendHandles.includes(user.userHandle);
      user.requestSent = outgoingHandles.includes(user.userHandle);
      user.hasIncomingRequest = incomingHandles.includes(user.userHandle);
    });
  }

  filterOutFriends(): void {
    const friendHandles = this.friends.map(f =>
      f.senderId === this.currentUserId ? f.receiverUserHandle : f.senderUserHandle
    );

    this.nearbyUsers = this.nearbyUsers.filter(user => !friendHandles.includes(user.userHandle));
    this.mutualSuggestions = this.mutualSuggestions.filter(user => !friendHandles.includes(user.userHandle));
  }

  addFriend(userHandle: string): void {
    this.actionLoading[userHandle] = true;
    this.friendService.sendFriendRequest(userHandle).subscribe({
      next: () => {
        const user = [...this.nearbyUsers, ...this.mutualSuggestions].find(u => u.userHandle === userHandle);
        if (user) user.requestSent = true;

        this.successMessage = 'Friend request sent!';
        this.actionLoading[userHandle] = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        this.actionLoading[userHandle] = false;
        this.handleError(error);
      }
    });
  }

  acceptRequest(requestId: string): void {
    this.friendService.acceptFriendRequest(requestId).subscribe({
      next: () => {
        this.successMessage = 'Friend request accepted!';
        this.loadData();
      },
      error: (error: HttpErrorResponse) => this.handleError(error)
    });
  }

  declineRequest(requestId: string): void {
    this.friendService.declineFriendRequest(requestId).subscribe({
      next: () => {
        this.successMessage = 'Friend request declined.';
        this.loadData();
      },
      error: (error: HttpErrorResponse) => this.handleError(error)
    });
  }

  cancelRequest(userHandle: string): void {
    this.friendService.cancelFriendRequest(userHandle).subscribe({
      next: () => {
        const user = [...this.nearbyUsers, ...this.mutualSuggestions].find(u => u.userHandle === userHandle);
        if (user) user.requestSent = false;

        this.successMessage = 'Friend request cancelled.';
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => this.handleError(error)
    });
  }

  unfriend(userHandle: string): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: <ConfirmDialogData>{
        title: 'Remove Friend',
        message: 'Are you sure you want to remove this friend?',
        confirmText: 'Remove',
        cancelText: 'Cancel'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.friendService.declineFriendRequest(userHandle).subscribe({
          next: () => {
            this.successMessage = 'Friend removed.';
            this.loadData();
          },
          error: (error: HttpErrorResponse) => this.handleError(error)
        });
      }
    });
  }

  removeFromSuggestion(userHandle: string): void {
    this.hiddenSuggestions.push(userHandle);
    localStorage.setItem('hiddenSuggestions', JSON.stringify(this.hiddenSuggestions));
    this.nearbyUsers = this.nearbyUsers.filter(u => u.userHandle !== userHandle);
    this.mutualSuggestions = this.mutualSuggestions.filter(u => u.userHandle !== userHandle);
  }

  handleError(error: HttpErrorResponse): void {
    this.loading = false;
    this.errorMessage = error.message || 'An error occurred.';
    this.snackBar.open(this.errorMessage, 'Close', { duration: 5000 });
    console.error('Error:', error);
  }

  navigateToChat(userId: string): void {
    this.router.navigate(['/user/chat'], { queryParams: { with: userId } });
  }

  navigateToProfile(userId: string): void {
    this.router.navigate(['friends/profile', userId]);
  }

  goBackToSidebar(): void {
    this.currentView = 'sidebar';
    this.router.navigate(['/friends/dashboard']);
  }

  getIncomingRequestId(userHandle: string): string | undefined {
    return this.incomingRequests.find(r => r.senderUserHandle === userHandle)?.id;
  }

  onSearchToggle(isOpen: boolean) {
    console.log('Search toggle:', isOpen);
  }

  getDistanceText(distance?: number): string {
    if (!distance) return '';
    if (distance < 1) return `${Math.round(distance * 1000)}m away`;
    return `${distance.toFixed(1)}km away`;
  }

  isUserOnline(user: UserSummary | FriendshipDto): boolean {
    return user.online === true;
  }

  getOnlineStatusText(user: UserSummary | FriendshipDto): string {
    if (user.online) return 'Online';
    return user.lastSeen || 'Offline';
  }
}