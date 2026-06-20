// src/app/home/home.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { BehaviorSubject, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { UserProfile, UserService } from '../user.service';

interface Post {
  id: number;
  author: string;
  authorImage: string;
  timeAgo: string;
  content: string;
  image?: string;
  likes: number;
  comments: number;
  shares: number;
  isSponsored?: boolean;
  isLiked?: boolean;
  category?: string;
}

@Component({
  selector: 'app-home',
  standalone: false,
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  postForm: FormGroup;
  posts$ = new BehaviorSubject<Post[]>([]);
  posts: Post[] = [];
  isCreatingPost = false;
  selectedFilter = 'all';
  user: UserProfile | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private userService: UserService,
    private snackBar: MatSnackBar,
    private router: Router
  ) {
    this.postForm = this.fb.group({
      content: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(500)]],
      image: ['']
    });
  }

  ngOnInit(): void {
    this.loadInitialData();
    this.setupSubscriptions();
    this.loadUserProfile();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupSubscriptions(): void {
    this.posts$.pipe(takeUntil(this.destroy$)).subscribe(posts => {
      this.posts = posts;
    });
  }

  private loadInitialData(): void {
    const initialPosts: Post[] = [
      {
        id: 1,
        author: 'Routine of Nepal banda',
        authorImage: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=80&h=80&fit=crop&crop=face',
        timeAgo: '3h',
        content:
          'Breaking News: Kathmandu ko Putalisadak ma Microbus le thakkar dida 2 jana student injured vayeka chhan!\n\nNews Source: Kathmandu Police Spokesperson',
        likes: 124,
        comments: 124,
        shares: 5,
        category: 'news',
        isLiked: false
      },
      {
        id: 2,
        author: 'Tech Nepal',
        authorImage: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=80&h=80&fit=crop&crop=face',
        timeAgo: '5h',
        content:
          "New JavaScript frameworks are emerging every day! What's your favorite for 2025?\n\n#WebDevelopment #JavaScript #Tech",
        image: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=600&h=400&fit=crop',
        likes: 89,
        comments: 23,
        shares: 12,
        category: 'tech',
        isLiked: true
      },
      {
        id: 3,
        author: 'Mountain Explorer',
        authorImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop&crop=face',
        timeAgo: '1d',
        content:
          "Just completed the Everest Base Camp trek! The views were absolutely breathtaking. Nepal's natural beauty never fails to amaze me.",
        image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=600&h=400&fit=crop',
        likes: 234,
        comments: 45,
        shares: 18,
        category: 'travel',
        isLiked: false
      }
    ];

    this.posts$.next(initialPosts);
  }

  /** Fetch the currently logged-in user profile */
  private loadUserProfile(): void {
    const token = localStorage.getItem('token');
    if (!token) {
      this.snackBar.open('Please log in first', 'Close', { duration: 3000 });
      this.router.navigate(['/auth/login']);
      return;
    }

    this.userService.getLoggedInUser().subscribe({
      next: (user) => {
        // Add mock stats if backend doesn’t supply them
        this.user = {
          ...user,
          postsCount: user.postsCount || Math.floor(Math.random() * 100) + 10,
          friendCount: user.friendCount || Math.floor(Math.random() * 500) + 100,
          // likesCount: user.likesCount || Math.floor(Math.random() * 1000) + 200,
          // sharesCount: user.sharesCount || Math.floor(Math.random() * 100) + 20
        };
      },
      error: (err) => {
        console.error('Error fetching profile:', err);
        this.snackBar.open('Failed to load user details', 'Close', { duration: 3000 });
      }
    });
  }

  createPost(): void {
    if (this.postForm.valid) {
      this.isCreatingPost = true;

      setTimeout(() => {
        const currentPosts = this.posts$.value;
        const newPost: Post = {
          id: currentPosts.length + 1,
          author: 'You',
          authorImage:
            this.user?.profilePicture ||
            'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop&crop=face',
          timeAgo: 'now',
          content: this.postForm.get('content')?.value || '',
          image: this.postForm.get('image')?.value || undefined,
          likes: 0,
          comments: 0,
          shares: 0,
          isLiked: false,
          category: 'personal'
        };

        this.posts$.next([newPost, ...currentPosts]);
        this.postForm.reset();
        this.isCreatingPost = false;
      }, 1000);
    }
  }

  likePost(post: Post): void {
    const updatedPosts = this.posts$.value.map(p =>
      p.id === post.id
        ? { ...p, isLiked: !p.isLiked, likes: p.isLiked ? p.likes - 1 : p.likes + 1 }
        : p
    );
    this.posts$.next(updatedPosts);
  }

  commentPost(post: Post): void {
    console.log('Opening comments for post:', post.id);
  }

  sharePost(post: Post): void {
    const updatedPosts = this.posts$.value.map(p =>
      p.id === post.id ? { ...p, shares: p.shares + 1 } : p
    );
    this.posts$.next(updatedPosts);
    console.log('Post shared successfully!');
  }

  filterPosts(category: string): void {
    this.selectedFilter = category;
  }

  get filteredPosts(): Post[] {
    return this.selectedFilter === 'all'
      ? this.posts
      : this.posts.filter(post => post.category === this.selectedFilter);
  }

  onImageSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = e => {
        this.postForm.patchValue({
          image: e.target?.result as string
        });
      };
      reader.readAsDataURL(file);
    }
  }

  logout(): void {
    this.userService.logout();
    this.snackBar.open('Logged out successfully', 'Close', { duration: 3000 });
    this.router.navigate(['/auth']);
  }

  openSettings(): void {
    console.log('Opening settings...');
  }

  openHelp(): void {
    console.log('Opening help...');
  }

  trackByPostId(index: number, post: Post): number {
    return post.id;
  }

  onImageError(event: any): void {
    event.target.src =
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop&crop=face';
  }
}