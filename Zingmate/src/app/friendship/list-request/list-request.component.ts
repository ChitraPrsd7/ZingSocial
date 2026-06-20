import { Component, OnInit } from '@angular/core';
import { FriendService, FriendshipDto } from '../friend.service';

import { Router } from '@angular/router';
import { environment } from '../../environment';
import { HttpErrorResponse } from '@angular/common/http';
import { MatDialog } from '@angular/material/dialog';
import { UserProfile, UserService } from '../../users/user.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-list-request',
  standalone:false,
  templateUrl: './list-request.component.html',
  styleUrls: ['./list-request.component.css']
})
export class ListRequestComponent implements OnInit {
  incomingRequests: FriendshipDto[] = [];
  selectedUser: UserProfile | null = null;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  loading = false;
  baseUrl = environment.baseUrl;
  selectedUserId: string | null = null;

  constructor(
    private friendService: FriendService,
    private userService: UserService,
    private router: Router,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadIncomingRequests();
  }

  loadIncomingRequests(): void {
    this.loading = true;
    this.errorMessage = null;

    this.friendService.getPendingIncomingRequests().subscribe({
      next: (data) => {
        this.incomingRequests = data
          .filter(r => r.status === 'PENDING')
          .map(r => ({
            ...r,
            senderProfilePicture: r.senderProfilePicture ? `${this.baseUrl}${r.senderProfilePicture}` : null,
            receiverProfilePicture: r.receiverProfilePicture ? `${this.baseUrl}${r.receiverProfilePicture}` : null
          }));
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => this.handleError(error)
    });
  }

  acceptRequest(requestId: string): void {
    const dialogData: ConfirmDialogData = {
      title: 'Accept Friend Request',
      message: 'Are you sure you want to accept this friend request?',
      confirmText: 'Accept',
      cancelText: 'Cancel',
      isDanger: false
    };

    this.dialog.open(ConfirmDialogComponent, { data: dialogData }).afterClosed().subscribe(result => {
      if (result) {
        this.friendService.acceptFriendRequest(requestId).subscribe({
          next: () => {
            this.successMessage = 'Friend request accepted!';
            setTimeout(() => this.successMessage = null, 3000);
            this.loadIncomingRequests();
            this.selectedUser = null;
            this.selectedUserId = null;
          },
          error: (error: HttpErrorResponse) => this.handleError(error)
        });
      }
    });
  }

  declineRequest(requestId: string): void {
    const dialogData: ConfirmDialogData = {
      title: 'Decline Friend Request',
      message: 'Are you sure you want to decline this friend request?',
      confirmText: 'Decline',
      cancelText: 'Cancel',
      isDanger: true
    };

    this.dialog.open(ConfirmDialogComponent, { data: dialogData }).afterClosed().subscribe(result => {
      if (result) {
        this.friendService.declineFriendRequest(requestId).subscribe({
          next: () => {
            this.successMessage = 'Friend request declined.';
            setTimeout(() => this.successMessage = null, 3000);
            this.loadIncomingRequests();
            this.selectedUser = null;
            this.selectedUserId = null;
          },
          error: (error: HttpErrorResponse) => this.handleError(error)
        });
      }
    });
  }

  selectUser(userId: string): void {
    this.selectedUserId = userId;
    this.userService.getUserProfileById(userId).subscribe({
      next: (profile: UserProfile) => {
        this.selectedUser = profile;
      },
      error: (error: HttpErrorResponse) => this.handleError(error)
    });
  }

  getRequestId(userId: string | null): string | undefined {
    if (!userId) return undefined;
    return this.incomingRequests.find(r => r.senderId === userId)?.id;
  }

  navigateToProfile(userId: string): void {
    this.router.navigate(['user/profile', userId]);
  }

  private handleError(error: HttpErrorResponse): void {
    this.loading = false;
    this.errorMessage = error.message || 'An error occurred. Please try again.';
    console.error('Error:', error);
    setTimeout(() => this.errorMessage = null, 5000);
  }
}