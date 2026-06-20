// src/app/auth/auth.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../environment';

export interface GlobalApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface AuthResponse {
  accessToken: string | null;
  email: string;
  id: string;
  message: string;
}

export interface RegisterResponse {
  email: string;
  userHandle: string;
  message: string;
  success: boolean;
}

export interface ForgotPasswordResponse {
  message: string;
  email: string;
  expiryTime: string;
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  newPassword: string;
}

export interface OtpRequest {
  email: string;
  otp: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  dateOfBirth: string;
  gender: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = `${environment.baseUrl}/api/v1/auth`;
  private userApiUrl = `${environment.baseUrl}/api/v1/users`;

  constructor(private http: HttpClient) {
    // Set user online when service initializes (if logged in)
    if (this.isLoggedIn()) {
      this.setOnlineStatus();
    }

    // Handle page visibility changes
    this.setupVisibilityListener();

    // Handle beforeunload (logout on close)
    this.setupBeforeUnloadListener();
  }

  private setupVisibilityListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (this.isLoggedIn()) {
          if (document.hidden) {
            this.setOfflineStatus();
          } else {
            this.setOnlineStatus();
          }
        }
      });
    }
  }

  private setupBeforeUnloadListener(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        if (this.isLoggedIn()) {
          // Use synchronous beacon for reliability on page close
          this.setOfflineStatusSync();
        }
      });
    }
  }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token || ''}`,
      'Content-Type': 'application/json'
    });
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }

  login(email: string, password: string): Observable<GlobalApiResponse<AuthResponse>> {
    return this.http.post<GlobalApiResponse<AuthResponse>>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap((res) => {
        if (res.data.accessToken) {
          localStorage.setItem('token', res.data.accessToken);
          localStorage.setItem('email', res.data.email);
          localStorage.setItem('userId', res.data.id);
          
          // Set user online after successful login
          setTimeout(() => this.setOnlineStatus(), 500);
        }
      })
    );
  }

  register(payload: RegisterRequest): Observable<GlobalApiResponse<RegisterResponse>> {
    return this.http.post<GlobalApiResponse<RegisterResponse>>(`${this.apiUrl}/register`, payload);
  }

  verifyOtp(payload: OtpRequest): Observable<GlobalApiResponse<AuthResponse>> {
    return this.http.post<GlobalApiResponse<AuthResponse>>(`${this.apiUrl}/verify-otp`, payload).pipe(
      tap((res) => {
        if (res.data.accessToken) {
          localStorage.setItem('token', res.data.accessToken);
          localStorage.setItem('email', res.data.email);
          localStorage.setItem('userId', res.data.id);
          
          // Set user online after OTP verification
          setTimeout(() => this.setOnlineStatus(), 500);
        }
      })
    );
  }

  forgotPassword(email: string): Observable<GlobalApiResponse<ForgotPasswordResponse>> {
    return this.http.post<GlobalApiResponse<ForgotPasswordResponse>>(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(email: string, body: Omit<ResetPasswordRequest, 'email'>): Observable<GlobalApiResponse<string>> {
    const payload: ResetPasswordRequest = { email, ...body };
    return this.http.post<GlobalApiResponse<string>>(`${this.apiUrl}/reset-password`, payload);
  }

  resendOtp(email: string, type: string): Observable<GlobalApiResponse<ForgotPasswordResponse>> {
    return this.http.post<GlobalApiResponse<ForgotPasswordResponse>>(`${this.apiUrl}/resend-otp`, { email, type });
  }

  // Set user online status (asynchronous)
  private setOnlineStatus(): void {
    if (!this.isLoggedIn()) return;

    this.http.post(`${this.userApiUrl}/online-status`, 
      { online: true }, 
      { headers: this.getAuthHeaders() }
    ).subscribe({
      next: () => console.log('User set to online'),
      error: (err) => console.error('Failed to set online status:', err)
    });
  }

  // Set user offline status (asynchronous)
  private setOfflineStatus(): void {
    if (!this.isLoggedIn()) return;

    this.http.post(`${this.userApiUrl}/online-status`, 
      { online: false }, 
      { headers: this.getAuthHeaders() }
    ).subscribe({
      next: () => console.log('User set to offline'),
      error: (err) => console.error('Failed to set offline status:', err)
    });
  }

  // Set user offline status (synchronous for page close)
  private setOfflineStatusSync(): void {
    const token = localStorage.getItem('token');
    if (!token) return;

    const data = JSON.stringify({ online: false });
    
    // Use sendBeacon for reliability on page close
    if (navigator.sendBeacon) {
      const blob = new Blob([data], { type: 'application/json' });
      // Note: sendBeacon doesn't support custom headers, so we append token to URL
      const url = `${this.userApiUrl}/online-status?token=${encodeURIComponent(token)}`;
      navigator.sendBeacon(url, blob);
    }
  }

  // Logout with proper backend call
  logout(): Observable<any> {
    return this.http.post(`${this.userApiUrl}/logout`, {}, {
      headers: this.getAuthHeaders()
    }).pipe(
      tap(() => {
        // Clear all local storage
        localStorage.removeItem('token');
        localStorage.removeItem('email');
        localStorage.removeItem('userId');
        localStorage.removeItem('locationPermissionAsked');
        console.log('User logged out successfully');
      })
    );
  }
}