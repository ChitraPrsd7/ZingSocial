import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';
import { environment } from '../environment';
import { Router } from '@angular/router';

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userHandle: string;
  displayName: string | null;
  profilePicture: string | null;
  coverPhoto: string | null;
  bio: string | null;
  role: string;
  active: boolean;
  verified: boolean;
  online?: boolean;
  dateOfBirth?: string;
  gender?: string;
  createdDate?: string;
  friendCount?: number;
  mutualFriendCount?: number;
  postsCount?: number;
  photos?: { url: string }[];
  posts?: { content: string; createdAt: string }[];
  friends?: UserSummary[];
  mutualFriends?: UserSummary[];
  workplace?: string | null;
  education?: string | null;
  currentCity?: string | null;
  hometown?: string | null;
  relationshipStatus?: string | null;
  showFriendsPublicly?: boolean;
  website?: string | null;
  interests?: string | null;
  lastSeen?: string | null;
  profileLocked?: boolean;
  about?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  hasRecentLocationChange?: boolean; // REQUIRED FOR "You just moved!" logic
}

export interface UserSummary {
  id: string;
  userHandle: string;
  displayName: string;
  profilePicture: string | null;
  friendCount?: number;
  mutualFriendCount?: number;
  mutualFriends?: UserSummary[];
  distance?: number;
  isFriend?: boolean;
  requestSent?: boolean;
  hasIncomingRequest?: boolean;
  profilePictureUrl?: string | null;
  profileLocked?: boolean;
  online?: boolean;
  lastSeen?: string | null;
}

export interface ApiResponse<T> {
  timestamp: string;
  message: string;
  data: T;
  status: 'OK' | 'ERROR';
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private friendshipApiUrl = `${environment.baseUrl}/api/friendships`;
  private apiUrl = `${environment.baseUrl}/api/v1/users`;

  private loggedInUserCache$?: Observable<UserProfile>;
  private friendsCache$?: Observable<UserSummary[]>;

  constructor(private http: HttpClient, private router: Router) {}

  getImageUrl(imagePath: string | null): string | null {
    if (!imagePath) return null;
    const correctedPath = imagePath.replace(/^\/[Uu]ploads\//, '/media/');
    return `${environment.baseUrl}${correctedPath}`;
  }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      Authorization: `Bearer ${token || ''}`
    });
  }

  getLoggedInUser(): Observable<UserProfile> {
    if (!this.loggedInUserCache$) {
      this.loggedInUserCache$ = this.http
        .get<ApiResponse<UserProfile>>(`${this.apiUrl}/me`, { headers: this.getAuthHeaders() })
        .pipe(
          map(res => this.transformUserProfile(res.data)),
          shareReplay(1),
          catchError(error => {
            if (error.status === 401) {
              this.logout();
              return throwError(() => new Error('Please log in to continue'));
            }
            return throwError(() => new Error(error.error?.message || 'Failed to fetch user profile'));
          })
        );
    }
    return this.loggedInUserCache$;
  }

  getUserProfileById(id: string): Observable<UserProfile> {
    return this.http
      .get<ApiResponse<UserProfile>>(`${this.apiUrl}/${id}`, { headers: this.getAuthHeaders() })
      .pipe(
        map(res => this.transformUserProfile(res.data)),
        catchError(this.handleError)
      );
  }

  getRecommendedUsers(): Observable<UserSummary[]> {
    return this.http
      .get<ApiResponse<UserSummary[]>>(`${this.apiUrl}/recommended`, { headers: this.getAuthHeaders() })
      .pipe(
        map(res => res.data.map(user => this.transformUserSummary(user))),
        catchError(this.handleError)
      );
  }

  updateUserLocation(latitude: number, longitude: number): Observable<UserProfile> {
    return this.http
      .put<ApiResponse<UserProfile>>(
        `${this.apiUrl}/location`,
        { latitude, longitude },
        { headers: this.getAuthHeaders() }
      )
      .pipe(
        map(res => {
          // Invalidate cache so next call gets fresh hasRecentLocationChange = true
          this.loggedInUserCache$ = undefined;
          return this.transformUserProfile(res.data);
        }),
        catchError(this.handleError)
      );
  }

  searchUsers(query: string): Observable<UserSummary[]> {
    return this.http
      .get<ApiResponse<UserSummary[]>>(`${this.apiUrl}/search?query=${encodeURIComponent(query)}`, {
        headers: this.getAuthHeaders()
      })
      .pipe(
        map(res => res.data.map(user => this.transformUserSummary(user))),
        catchError(this.handleError)
      );
  }

  updateUser(userId: string, userData: Partial<UserProfile>, profilePicture?: File, coverPhoto?: File): Observable<UserProfile> {
    const formData = new FormData();
    formData.append('userData', new Blob([JSON.stringify(userData)], { type: 'application/json' }));
    if (profilePicture) formData.append('profilePicture', profilePicture);
    if (coverPhoto) formData.append('coverPhoto', coverPhoto);

    this.loggedInUserCache$ = undefined;

    return this.http
      .put<ApiResponse<UserProfile>>(`${this.apiUrl}/${userId}`, formData, { headers: this.getAuthHeaders() })
      .pipe(
        map(res => this.transformUserProfile(res.data)),
        catchError(this.handleError)
      );
  }

  deleteUser(userId: string): Observable<void> {
    return this.http
      .delete<void>(`${this.apiUrl}/${userId}`, { headers: this.getAuthHeaders() })
      .pipe(catchError(this.handleError));
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    localStorage.removeItem('userId');
    localStorage.removeItem('locationPermissionAsked');
    this.loggedInUserCache$ = undefined;
    this.friendsCache$ = undefined;
    this.router.navigate(['/login']);
  }

  getFriends(): Observable<UserSummary[]> {
    if (!this.friendsCache$) {
      this.friendsCache$ = this.http
        .get<ApiResponse<any[]>>(`${this.friendshipApiUrl}/friends`, { headers: this.getAuthHeaders() })
        .pipe(
          map(res =>
            res.data.map(f => {
              const isSender = f.senderId === localStorage.getItem('userId');
              return {
                id: isSender ? f.receiverId : f.senderId,
                userHandle: isSender ? f.receiverUserHandle : f.senderUserHandle,
                displayName: isSender ? f.receiverDisplayName : f.senderDisplayName,
                profilePicture: this.getImageUrl(isSender ? f.receiverProfilePicture : f.senderProfilePicture),
                friendCount: 0,
                mutualFriendCount: f.mutualFriends?.length || 0,
                mutualFriends: f.mutualFriends?.map((mf: UserSummary) => this.transformUserSummary(mf)),
                profileLocked: false
              } as UserSummary;
            })
          ),
          shareReplay(1),
          catchError(this.handleError)
        );
    }
    return this.friendsCache$;
  }

  setProfileLock(locked: boolean): Observable<UserProfile> {
    this.loggedInUserCache$ = undefined;
    return this.http
      .put<ApiResponse<UserProfile>>(`${this.apiUrl}/profile-lock`, { locked }, { headers: this.getAuthHeaders() })
      .pipe(
        map(res => this.transformUserProfile(res.data)),
        catchError(this.handleError)
      );
  }

  private transformUserProfile(user: UserProfile): UserProfile {
    return {
      ...user,
      dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : undefined,
      createdDate: user.createdDate ? new Date(user.createdDate).toISOString().split('T')[0] : undefined,
      profilePicture: this.getImageUrl(user.profilePicture),
      coverPhoto: this.getImageUrl(user.coverPhoto),
      photos: user.photos ? user.photos.map(photo => ({ url: this.getImageUrl(photo.url) as string })) : [],
      posts: user.posts || [],
      friends: user.friends ? user.friends.map(friend => this.transformUserSummary(friend)) : [],
      mutualFriends: user.mutualFriends ? user.mutualFriends.map(friend => this.transformUserSummary(friend)) : [],
      profileLocked: user.profileLocked ?? false,
      online: user.online ?? false,
      hasRecentLocationChange: user.hasRecentLocationChange ?? false
    };
  }

  private transformUserSummary(user: UserSummary): UserSummary {
    return {
      ...user,
      profilePicture: this.getImageUrl(user.profilePicture),
      friendCount: user.friendCount ?? 0,
      mutualFriendCount: user.mutualFriendCount ?? 0,
      distance: user.distance ?? undefined,
      mutualFriends: user.mutualFriends ? user.mutualFriends.map(friend => this.transformUserSummary(friend)) : undefined,
      profilePictureUrl: this.getImageUrl(user.profilePicture),
      profileLocked: user.profileLocked ?? false,
      online: user.online ?? false
    };
  }

  private handleError = (error: any): Observable<never> => {
    console.error('Error in UserService:', error);
    const errorMessage = error.error?.message || 'An error occurred. Please try again.';
    if (error.status === 401) {
      this.logout();
      return throwError(() => new Error('Please log in to continue'));
    }
    return throwError(() => new Error(errorMessage));
  };
}