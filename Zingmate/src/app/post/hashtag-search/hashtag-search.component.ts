import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PostService } from '../service/post.service';
import { Post } from '../models/post.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-hashtag-search',
  standalone:false,
  templateUrl: './hashtag-search.component.html',
  styleUrls: ['./hashtag-search.component.css']
})
export class HashtagSearchComponent implements OnInit, OnDestroy {
  hashtag: string = '';
  posts: Post[] = [];
  loading = false;
  private routeSub: Subscription | null = null;

  constructor(
    private route: ActivatedRoute,
    private postService: PostService,
    private snackBar: MatSnackBar,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.routeSub = this.route.params.subscribe(params => {
      this.hashtag = params['hashtag']?.trim();
      if (this.hashtag) {
        this.posts = []; // Reset posts to avoid stale data
        this.loadPosts();
      } else {
        this.snackBar.open('Invalid hashtag', 'OK', { duration: 3000 });
        this.navigateToHome();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.routeSub) {
      this.routeSub.unsubscribe();
    }
  }

  loadPosts(): void {
    if (!this.hashtag) return;
    this.loading = true;
    this.postService.searchPostsByHashtag(this.hashtag).subscribe({
      next: (response) => {
        if (response.status === 'OK') {
          this.posts = response.data;
        } else {
          this.snackBar.open(response.message || 'Failed to load posts', 'OK', { duration: 3000 });
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading posts:', err);
        this.snackBar.open('Failed to load posts', 'OK', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  onPostUpdated(): void {
    this.loadPosts();
    this.loadpostdata();
  }

  navigateToHashtag(hashtag: string): void {
    const cleanHashtag = hashtag.replace(/^#/, '');
    this.router.navigate(['/hashtag', cleanHashtag]);
  }

  navigateToHome(): void {
    this.router.navigate(['/']);
  }

  trackByPostId(index: number, post: Post): string {
    return post.id;
  }

  loadpostdata():void{

      this.postService.searchPostsByHashtag(this.hashtag).subscribe({
      next: (response) => {
        if (response.status === 'OK') {
          this.posts = response.data;
        } else {
          this.snackBar.open(response.message || 'Failed to load posts', 'OK', { duration: 3000 });
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading posts:', err);
        this.snackBar.open('Failed to load posts', 'OK', { duration: 3000 });
        this.loading = false;
      }
    });
  }

}