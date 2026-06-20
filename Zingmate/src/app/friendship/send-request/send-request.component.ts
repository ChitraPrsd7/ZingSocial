import { Component } from '@angular/core';
import { FriendService } from '../friend.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-send-request',
  standalone: false,
  templateUrl: './send-request.component.html',
  styleUrls: ['./send-request.component.css']
})
export class SendRequestComponent {
  receiverUserHandle: string = '';
  errorMessage: string = '';
  successMessage: string = '';
  loading: boolean = false;

  constructor(private friendService: FriendService, private router: Router) {}

  sendRequest(): void {
    if (this.loading) return;
    if (!this.receiverUserHandle.trim()) {
      this.errorMessage = 'Please enter a valid user handle.';
      return;
    }

    this.loading = true;
    this.friendService.sendFriendRequest(this.receiverUserHandle).subscribe({
      next: () => {
        this.successMessage = 'Friend request sent successfully!';
        this.errorMessage = '';
        this.receiverUserHandle = '';
        setTimeout(() => {
          this.successMessage = '';
          this.router.navigate(['/friends']);
        }, 2000);
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to send request. Please ensure the user handle is valid.';
        this.successMessage = '';
        this.loading = false;
      }
    });
  }
}