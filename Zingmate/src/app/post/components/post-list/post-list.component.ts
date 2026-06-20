import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { PostService } from '../../service/post.service';
import { Post, ApiResponse } from '../../models/post.model';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-post-list',
  standalone: false,
  templateUrl: './post-list.component.html',
  styleUrls: ['./post-list.component.css']
})
export class PostListComponent implements OnInit, OnChanges {
  @Input() userHandle!: string;
  posts: Post[] = [];
  loading = false;
  hasMorePosts = true;
  currentPage = 0;
  postsPerPage = 10;

  constructor(
    private postService: PostService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    if (this.userHandle) {
      this.loadUserPosts();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['userHandle'] && !changes['userHandle'].firstChange) {
      this.resetAndLoad();
    }
  }

  resetAndLoad(): void {
    this.posts = [];
    this.currentPage = 0;
    this.hasMorePosts = true;
    this.loadUserPosts();
  }

  loadUserPosts(loadMore: boolean = false): void {
    if (this.loading || (!loadMore && this.posts.length > 0)) return;

    this.loading = true;
    this.postService.getUserPosts(this.userHandle, this.currentPage, this.postsPerPage).subscribe({
      next: (response: ApiResponse<Post[]>) => {
        if (response.status === 'OK') {
          const newPosts = response.data || [];
          this.posts = loadMore ? [...this.posts, ...newPosts] : newPosts;
          this.hasMorePosts = newPosts.length === this.postsPerPage;
        } else {
          this.snackBar.open(response.message, 'OK', { duration: 3000 });
        }
        this.loading = false;
      },
      error: (err) => {
        this.snackBar.open('Failed to load user posts', 'OK', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  onLoadMorePosts(): void {
    if (this.hasMorePosts && !this.loading) {
      this.currentPage++;
      this.loadUserPosts(true);
    }
  }

  onPostUpdated(): void {
    // Refresh the current posts
    this.resetAndLoad();
  }

  onPostDeleted(): void {
    // Refresh the current posts
    this.resetAndLoad();
  }

  trackByPostId(index: number, post: Post): string {
    return post.id;
  }
}