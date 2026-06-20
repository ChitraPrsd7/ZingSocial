import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Post, PostRequest, CommentRequest, ReactionRequest, ApiResponse, Comment, ReactionType } from '../models/post.model';
import { environment } from '../../environment';

@Injectable({
  providedIn: 'root'
})
export class PostService {
  private apiUrl = `${environment.baseUrl}/api/posts`;

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      Authorization: `Bearer ${token || ''}`
    });
  }

  reactToPost(id: string, type: ReactionType | null): Observable<ApiResponse<Post>> {
    const request: ReactionRequest = { type };
    return this.http.post<ApiResponse<Post>>(`${this.apiUrl}/${id}/react`, request, { headers: this.getAuthHeaders() });
  }

  // Other methods (unchanged from previous response)
  createPost(request: PostRequest, image?: File, video?: File): Observable<ApiResponse<Post>> {
    const formData = new FormData();
    formData.append('data', JSON.stringify(request));
    if (image) formData.append('image', image);
    if (video) formData.append('video', video);
    return this.http.post<ApiResponse<Post>>(this.apiUrl, formData, { headers: this.getAuthHeaders() });
  }

  updatePost(id: string, request: PostRequest, image?: File, video?: File): Observable<ApiResponse<Post>> {
    const formData = new FormData();
    formData.append('data', JSON.stringify(request));
    if (image) formData.append('image', image);
    if (video) formData.append('video', video);
    return this.http.put<ApiResponse<Post>>(`${this.apiUrl}/${id}`, formData, { headers: this.getAuthHeaders() });
  }

  deletePost(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.apiUrl}/${id}`, { headers: this.getAuthHeaders() });
  }

  getPost(id: string): Observable<ApiResponse<Post>> {
    return this.http.get<ApiResponse<Post>>(`${this.apiUrl}/${id}`, { headers: this.getAuthHeaders() });
  }

  getFeed(): Observable<ApiResponse<Post[]>> {
    return this.http.get<ApiResponse<Post[]>>(`${this.apiUrl}/feed`, { headers: this.getAuthHeaders() });
  }

  getUserPosts(userHandle: string, page: number, size: number): Observable<ApiResponse<Post[]>> {
    return this.http.get<ApiResponse<Post[]>>(
      `${this.apiUrl}/user/${userHandle}?page=${page}&size=${size}&sort=createdAt,desc`,
      { headers: this.getAuthHeaders() }
    );
  }

  searchPostsByHashtag(hashtag: string): Observable<ApiResponse<Post[]>> {
    return this.http.get<ApiResponse<Post[]>>(`${this.apiUrl}/hashtag/${hashtag}`, { headers: this.getAuthHeaders() });
  }

  getPendingTaggedPosts(): Observable<ApiResponse<Post[]>> {
    return this.http.get<ApiResponse<Post[]>>(`${this.apiUrl}/tags/pending`, { headers: this.getAuthHeaders() });
  }

  approveTag(id: string): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(`${this.apiUrl}/tags/approve/${id}`, {}, { headers: this.getAuthHeaders() });
  }

  rejectTag(id: string): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(`${this.apiUrl}/tags/reject/${id}`, {}, { headers: this.getAuthHeaders() });
  }

  commentOnPost(id: string, text: string, parentCommentId?: string): Observable<ApiResponse<Comment>> {
    const request: CommentRequest = { text, parentCommentId };
    return this.http.post<ApiResponse<Comment>>(`${this.apiUrl}/${id}/comment`, request, { headers: this.getAuthHeaders() });
  }

  editComment(commentId: string, text: string): Observable<ApiResponse<Comment>> {
    const request: CommentRequest = { text };
    return this.http.put<ApiResponse<Comment>>(`${this.apiUrl}/comment/${commentId}`, request, { headers: this.getAuthHeaders() });
  }

  deleteComment(commentId: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.apiUrl}/comment/${commentId}`, { headers: this.getAuthHeaders() });
  }

  sharePost(id: string, request: PostRequest, image?: File, video?: File): Observable<ApiResponse<Post>> {
    const formData = new FormData();
    formData.append('data', JSON.stringify(request));
    if (image) formData.append('image', image);
    if (video) formData.append('video', video);
    return this.http.post<ApiResponse<Post>>(`${this.apiUrl}/${id}/share`, formData, { headers: this.getAuthHeaders() });
  }

  getCommentReplies(commentId: string): Observable<ApiResponse<Comment[]>> {
    return this.http.get<ApiResponse<Comment[]>>(`${this.apiUrl}/comment/${commentId}/replies`, { headers: this.getAuthHeaders() });
  }

  getImageUrl(imagePath: string | null): string | null {
    if (!imagePath) return null;
    const correctedPath = imagePath.replace(/^\/[Uu]ploads\//, '/media/');
    return `${environment.baseUrl}${correctedPath}`;
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    localStorage.removeItem('userId');
  }
}