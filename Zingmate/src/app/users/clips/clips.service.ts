import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environment';

// ─── Interfaces matching backend DTOs ────────────────────────────────────────

export interface ClipCreator {
  id: string;
  handle: string;
  displayName: string;
  profilePicture: string | null;
}

export interface ClipComment {
  id: string;
  authorId: string;
  authorHandle: string;
  authorDisplayName: string;
  authorProfilePicture: string | null;
  text: string;
  parentCommentId: string | null;
  replies: ClipComment[];
  createdDate: string;
  ago: string;
}

export interface Clip {
  id: string;
  creatorId: string;
  creatorHandle: string;
  creatorDisplayName: string;
  creatorProfilePicture: string | null;
  videoUrl: string;
  thumbnailUrl: string | null;
  caption: string;
  category: string;
  hashtags: string[];
  likes: number;
  commentCount: number;
  saves: number;
  views: number;
  isLiked: boolean;
  isSaved: boolean;
  createdDate: string;
  ago: string;
}

export interface ClipFeedResponse {
  clips: Clip[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

interface ApiResponse<T> {
  timestamp: string;
  message: string;
  data: T;
  status: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

@Injectable({
  providedIn: 'root'
})
export class ClipsService {
  private readonly baseUrl = `${environment.baseUrl}/api/clips`;

  constructor(private http: HttpClient) {}

  // ─── Auth header ─────────────────────────────────────────────────────────────
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({ Authorization: `Bearer ${token || ''}` });
  }

  // ─── Feed ─────────────────────────────────────────────────────────────────

  /**
   * Fetch the paginated clip feed.
   * @param page   0-based page index
   * @param size   Number of clips per page (backend caps at 20)
   * @param category  Optional category filter
   */
  getFeed(page = 0, size = 10, category?: string): Observable<ClipFeedResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (category && category.trim()) {
      params = params.set('category', category);
    }

    return this.http
      .get<ApiResponse<ClipFeedResponse>>(this.baseUrl, {
        headers: this.getHeaders(),
        params
      })
      .pipe(
        map(res => {
          const feed = res.data;
          if (feed && feed.clips) {
            feed.clips = feed.clips.map(clip => this.formatClipUrls(clip));
          }
          return feed;
        }),
        catchError(this.handleError)
      );
  }

  // ─── Single Clip ──────────────────────────────────────────────────────────

  getClip(clipId: string): Observable<Clip> {
    return this.http
      .get<ApiResponse<Clip>>(`${this.baseUrl}/${clipId}`, { headers: this.getHeaders() })
      .pipe(map(res => this.formatClipUrls(res.data)), catchError(this.handleError));
  }

  // ─── User Clips ───────────────────────────────────────────────────────────

  getClipsByUser(userId: string): Observable<Clip[]> {
    return this.http
      .get<ApiResponse<Clip[]>>(`${this.baseUrl}/user/${userId}`, { headers: this.getHeaders() })
      .pipe(map(res => res.data.map(clip => this.formatClipUrls(clip))), catchError(this.handleError));
  }

  // ─── Upload ───────────────────────────────────────────────────────────────

  /**
   * Upload a new clip using multipart/form-data.
   * The "data" part contains the JSON metadata; "video" is the required file.
   */
  uploadClip(
    caption: string,
    category: string,
    hashtags: string[],
    videoFile: File,
    thumbnailFile?: File
  ): Observable<Clip> {
    const metadata = { caption, category, hashtags };
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    formData.append('video', videoFile);
    if (thumbnailFile) {
      formData.append('thumbnail', thumbnailFile);
    }

    return this.http
      .post<ApiResponse<Clip>>(this.baseUrl, formData, { headers: this.getHeaders() })
      .pipe(map(res => this.formatClipUrls(res.data)), catchError(this.handleError));
  }

  // ─── Like ─────────────────────────────────────────────────────────────────

  toggleLike(clipId: string): Observable<Clip> {
    return this.http
      .post<ApiResponse<Clip>>(`${this.baseUrl}/${clipId}/like`, {}, { headers: this.getHeaders() })
      .pipe(map(res => this.formatClipUrls(res.data)), catchError(this.handleError));
  }

  // ─── Save ─────────────────────────────────────────────────────────────────

  toggleSave(clipId: string): Observable<Clip> {
    return this.http
      .post<ApiResponse<Clip>>(`${this.baseUrl}/${clipId}/save`, {}, { headers: this.getHeaders() })
      .pipe(map(res => this.formatClipUrls(res.data)), catchError(this.handleError));
  }

  // ─── Delete ───────────────────────────────────────────────────────────────

  deleteClip(clipId: string): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/${clipId}`, { headers: this.getHeaders() })
      .pipe(catchError(this.handleError));
  }

  // ─── Comments ─────────────────────────────────────────────────────────────

  getComments(clipId: string): Observable<ClipComment[]> {
    return this.http
      .get<ApiResponse<ClipComment[]>>(`${this.baseUrl}/${clipId}/comments`, { headers: this.getHeaders() })
      .pipe(map(res => res.data.map(comment => this.formatCommentUrls(comment))), catchError(this.handleError));
  }

  addComment(clipId: string, text: string, parentCommentId?: string): Observable<ClipComment> {
    const body = { text, parentCommentId: parentCommentId ?? null };
    return this.http
      .post<ApiResponse<ClipComment>>(`${this.baseUrl}/${clipId}/comments`, body, {
        headers: this.getHeaders()
      })
      .pipe(map(res => this.formatCommentUrls(res.data)), catchError(this.handleError));
  }

  deleteComment(commentId: string): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/comments/${commentId}`, { headers: this.getHeaders() })
      .pipe(catchError(this.handleError));
  }

  // ─── Helpers to map URLs ──────────────────────────────────────────────────

  private formatClipUrls(clip: Clip): Clip {
    if (!clip) return clip;
    return {
      ...clip,
      videoUrl: this.resolveMediaUrl(clip.videoUrl) || '',
      thumbnailUrl: this.resolveMediaUrl(clip.thumbnailUrl),
      creatorProfilePicture: this.resolveMediaUrl(clip.creatorProfilePicture)
    };
  }

  private formatCommentUrls(comment: ClipComment): ClipComment {
    if (!comment) return comment;
    return {
      ...comment,
      authorProfilePicture: this.resolveMediaUrl(comment.authorProfilePicture),
      replies: comment.replies ? comment.replies.map(r => this.formatCommentUrls(r)) : []
    };
  }

  private resolveMediaUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const correctedPath = url.replace(/^\/[Uu]ploads\//, '/media/');
    return `${environment.baseUrl}${correctedPath}`;
  }

  // ─── Error handler ────────────────────────────────────────────────────────

  private handleError = (error: any): Observable<never> => {
    console.error('[ClipsService] HTTP error:', error);
    const message = error.error?.message || 'An error occurred. Please try again.';
    return throwError(() => new Error(message));
  };
}
