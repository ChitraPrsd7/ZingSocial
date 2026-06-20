import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../environment';
import { HttpErrorResponse } from '@angular/common/http';
import { MatDialog } from '@angular/material/dialog';
import { UserService } from '../../users/user.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../components/confirm-dialog/confirm-dialog.component';
import { FriendService } from '../friend.service';

export interface FriendshipDto {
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
  mutualFriendCount?: number;
  otherUserHandle?: string;
}

@Component({
  selector: 'app-users-list',
  standalone: false,
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.css']
})
export class UsersListComponent implements OnInit {
  friends: FriendshipDto[] = [];
  filteredFriends: FriendshipDto[] = [];
  paginatedFriends: FriendshipDto[] = [];
  errorMessage: string | null = null;
  successMessage: string | null = null;
  loading = false;
  currentUserId: string | null = null;
  baseUrl = environment.baseUrl;
  searchTerm: string = '';
  currentPage: number = 1;
  pageSize: number = 10;
  defaultProfilePic: string = 'https://via.placeholder.com/150';

  constructor(
    private friendService: FriendService,
    private userService: UserService,
    private router: Router,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.currentUserId = localStorage.getItem('userId');
    if (!this.currentUserId) {
      console.error('User ID not found in localStorage');
      return;
    }
    this.loadFriends();
  }

  loadFriends(): void {
    this.loading = true;
    this.errorMessage = null;

    this.friendService.getFriends().subscribe({
      next: (data) => {
        this.friends = data
          .filter(f => f.status === 'ACCEPTED')
          .map(f => ({
            ...f,
            senderProfilePicture: this.userService.getImageUrl(f.senderProfilePicture) || this.defaultProfilePic,
            receiverProfilePicture: this.userService.getImageUrl(f.receiverProfilePicture) || this.defaultProfilePic,
            otherUserHandle: f.senderId === this.currentUserId ? f.receiverUserHandle : f.senderUserHandle
          }));

        this.filteredFriends = [...this.friends];
        this.paginate();
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => this.handleError(error)
    });
  }

  filterFriends(): void {
    if (!this.searchTerm.trim()) {
      this.filteredFriends = [...this.friends];
    } else {
      const term = this.searchTerm.toLowerCase();
      this.filteredFriends = this.friends.filter(f => {
        const name = this.getFriendName(f).toLowerCase();
        const handle = this.getFriendHandle(f).toLowerCase();
        return name.includes(term) || handle.includes(term);
      });
    }
    this.currentPage = 1;
    this.paginate();
  }

  paginate(): void {
    const start = (this.currentPage - 1) * this.pageSize;
    this.paginatedFriends = this.filteredFriends.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.ceil(this.filteredFriends.length / this.pageSize);
  }

  getPages(): (number | string)[] {
    const pages: (number | string)[] = [];
    const total = this.totalPages;

    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (this.currentPage > 3) pages.push('...');

      const start = Math.max(2, this.currentPage - 1);
      const end = Math.min(total - 1, this.currentPage + 1);

      for (let i = start; i <= end; i++) pages.push(i);

      if (this.currentPage < total - 2) pages.push('...');
      pages.push(total);
    }
    return pages;
  }

  goToPage(page: number | string): void {
    if (typeof page === 'number') {
      this.currentPage = page;
      this.paginate();
    }
  }

  getFriendName(friend: FriendshipDto): string {
    return friend.senderId === this.currentUserId
      ? friend.receiverDisplayName || 'Unknown User'
      : friend.senderDisplayName || 'Unknown User';
  }

  getFriendHandle(friend: FriendshipDto): string {
    return friend.otherUserHandle || 'unknown';
  }

  getFriendProfilePic(friend: FriendshipDto): string {
    const pic = friend.senderId === this.currentUserId
      ? friend.receiverProfilePicture
      : friend.senderProfilePicture;
    return pic || this.defaultProfilePic;
  }

  getFriendId(friend: FriendshipDto): string {
    return friend.senderId === this.currentUserId ? friend.receiverId : friend.senderId;
  }

  unfriend(friend: FriendshipDto): void {
    const userHandle = this.getFriendHandle(friend);
    const dialogData: ConfirmDialogData = {
      title: 'Unfriend User',
      message: `Are you sure you want to unfriend @${userHandle}?`,
      confirmText: 'Unfriend',
      cancelText: 'Cancel',
      isDanger: true
    };

    this.dialog.open(ConfirmDialogComponent, { data: dialogData }).afterClosed().subscribe(result => {
      if (result) {
        this.friendService.unfriend(userHandle).subscribe({
          next: () => {
            this.successMessage = `Unfriended @${userHandle}!`;
            setTimeout(() => this.successMessage = null, 3000);
            this.loadFriends();
          },
          error: (error: HttpErrorResponse) => this.handleError(error)
        });
      }
    });
  }
// Inside UsersListComponent (or any friend list component)
messageUser(friend: FriendshipDto): void {
  const friendId = this.getFriendId(friend);

  // THIS LINE OPENS CHAT INSTANTLY — EVEN IF NO CONVERSATION EXISTS YET
  this.router.navigate(['/user/chat'], { 
    queryParams: { with: friendId },
    // This removes the ?with=... from URL after opening (clean URL)
    replaceUrl: false 
  });
}

  viewProfile(friend: FriendshipDto): void {
    const userId = this.getFriendId(friend);
    this.router.navigate(['/friends/profile', userId]);
  }

  private handleError(error: HttpErrorResponse): void {
    this.loading = false;
    this.errorMessage = error.error?.message || error.message || 'An error occurred. Please try again.';
    console.error('Error:', error);
    setTimeout(() => this.errorMessage = null, 5000);
  }
}