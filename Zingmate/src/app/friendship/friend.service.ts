// src/app/friendship/friend.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../environment';
import { Router } from '@angular/router';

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
  friendCount?: number;
  
  // Online status fields
  online?: boolean;
  lastSeen?: string;
}

@Injectable({
  providedIn: 'root'
})
export class FriendService {
  private apiUrl = `${environment.baseUrl}/api/friendships`;

  constructor(private http: HttpClient, private router: Router) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token || ''}`,
      'Content-Type': 'application/json'
    });
  }

  sendFriendRequest(receiverUserHandle: string): Observable<FriendshipDto> {
    return this.http.post<{ message: string; data: FriendshipDto }>(`${this.apiUrl}/request/${receiverUserHandle}`, {}, { headers: this.getAuthHeaders() })
      .pipe(map(res => res.data), catchError(this.handleError.bind(this)));
  }

  getFriends(): Observable<FriendshipDto[]> {
    return this.http.get<{ message: string; data: FriendshipDto[] }>(`${this.apiUrl}/friends`, { headers: this.getAuthHeaders() })
      .pipe(map(res => res.data), catchError(this.handleError.bind(this)));
  }

  getPendingIncomingRequests(): Observable<FriendshipDto[]> {
    return this.http.get<{ message: string; data: FriendshipDto[] }>(`${this.apiUrl}/requests/incoming`, { headers: this.getAuthHeaders() })
      .pipe(map(res => res.data), catchError(this.handleError.bind(this)));
  }

  getPendingOutgoingRequests(): Observable<FriendshipDto[]> {
    return this.http.get<{ message: string; data: FriendshipDto[] }>(`${this.apiUrl}/requests/outgoing`, { headers: this.getAuthHeaders() })
      .pipe(map(res => res.data), catchError(this.handleError.bind(this)));
  }

  acceptFriendRequest(requestId: string): Observable<FriendshipDto> {
    return this.http.post<{ message: string; data: FriendshipDto }>(`${this.apiUrl}/accept/${requestId}`, {}, { headers: this.getAuthHeaders() })
      .pipe(map(res => res.data), catchError(this.handleError.bind(this)));
  }

  declineFriendRequest(requestId: string): Observable<FriendshipDto> {
    return this.http.post<{ message: string; data: FriendshipDto }>(`${this.apiUrl}/decline/${requestId}`, {}, { headers: this.getAuthHeaders() })
      .pipe(map(res => res.data), catchError(this.handleError.bind(this)));
  }

  cancelFriendRequest(requestId: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/cancel/${requestId}`, {}, { headers: this.getAuthHeaders() })
      .pipe(catchError(this.handleError.bind(this)));
  }

  unfriend(userHandle: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/friends/${userHandle}`, { headers: this.getAuthHeaders() })
      .pipe(catchError(this.handleError.bind(this)));
  }

  blockUser(userHandle: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/block/${userHandle}`, {}, { headers: this.getAuthHeaders() })
      .pipe(catchError(this.handleError.bind(this)));
  }

  unblockUser(userHandle: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/unblock/${userHandle}`, {}, { headers: this.getAuthHeaders() })
      .pipe(catchError(this.handleError.bind(this)));
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let msg = 'An error occurred';
    if (error.error instanceof ErrorEvent) {
      msg = error.error.message;
    } else if (error.status === 403 || error.status === 401) {
      msg = 'Unauthorized. Please log in.';
      console.log('Forbidden error - redirecting to login');
      localStorage.removeItem('token');
      this.router.navigate(['/login']);
    } else {
      msg = error.error?.message || `Error ${error.status}: ${error.message}`;
    }
    return throwError(() => new Error(msg));
  }
}