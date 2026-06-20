import { Component, EventEmitter, Output, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { PostService } from '../service/post.service';
import { Post, PostRequest } from '../models/post.model';
import { environment } from '../../environment';
import { UserService, UserSummary, UserProfile } from '../../users/user.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-create-post',
  standalone: false,
  templateUrl: './create-post.component.html',
  styleUrls: ['./create-post.component.css'],
  animations: [
    trigger('slideDown', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate('200ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ opacity: 0, transform: 'translateY(-10px)' }))
      ])
    ])
  ]
})
export class CreatePostComponent implements OnInit {
  @Output() postCreated = new EventEmitter<Post>();
  
  postForm: FormGroup;
  imagePreview: string | null = null;
  isCreatingPost = false;
  friends: UserSummary[] = [];
  searchTerm: string = '';
  searchResults: UserSummary[] = [];
  selectedTags: UserSummary[] = [];
  hashtags: string[] = [];
  showTagSearch = false;
  showHashtagInput = false;
  currentUser: UserProfile | null = null;

  constructor(
    private fb: FormBuilder,
    private postService: PostService,
    private userService: UserService,
    private snackBar: MatSnackBar
  ) {
    this.postForm = this.fb.group({
      text: ['', [Validators.required, Validators.maxLength(2000)]],
      image: [''],
      visibility: ['PUBLIC'],
      hashtags: [''],
    });
  }

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadFriends();
  }

  loadCurrentUser(): void {
    this.userService.getLoggedInUser().subscribe({
      next: (user) => {
        this.currentUser = user;
      },
      error: () => {
        this.snackBar.open('Failed to load user profile', 'OK', { duration: 3000 });
      }
    });
  }

  loadFriends(): void {
    this.userService.getFriends().subscribe({
      next: (friends) => {
        this.friends = friends;
      },
      error: () => {
        this.snackBar.open('Failed to load friends', 'OK', { duration: 3000 });
      }
    });
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.snackBar.open('Image size should be less than 5MB', 'OK', { duration: 3000 });
        return;
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.snackBar.open('Please select a valid image file', 'OK', { duration: 3000 });
        return;
      }
      
      this.postForm.patchValue({ image: file });
      const reader = new FileReader();
      reader.onload = () => (this.imagePreview = reader.result as string);
      reader.readAsDataURL(file);
    }
  }

  removeImage(): void {
    this.postForm.patchValue({ image: '' });
    this.imagePreview = null;
    
    // Reset file input
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  toggleTagSearch(): void {
    this.showTagSearch = !this.showTagSearch;
    this.showHashtagInput = false;
    this.searchTerm = '';
    this.searchResults = [];
  }

  toggleHashtagInput(): void {
    this.showHashtagInput = !this.showHashtagInput;
    this.showTagSearch = false;
  }

  searchUsers(): void {
    if (this.searchTerm.trim()) {
      this.userService.searchUsers(this.searchTerm).subscribe({
        next: (results) => {
          this.searchResults = results.filter(
            user => !this.selectedTags.some(tag => tag.id === user.id)
          );
        },
        error: () => {
          this.snackBar.open('Failed to search users', 'OK', { duration: 3000 });
        }
      });
    } else {
      this.searchResults = [];
    }
  }

  addTag(user: UserSummary): void {
    if (!this.selectedTags.some(tag => tag.id === user.id)) {
      this.selectedTags.push(user);
    }
    this.searchTerm = '';
    this.searchResults = [];
    this.showTagSearch = false;
  }

  removeTag(user: UserSummary): void {
    this.selectedTags = this.selectedTags.filter(tag => tag.id !== user.id);
  }

  addHashtag(): void {
    const hashtagInput = this.postForm.get('hashtags')?.value?.trim();
    if (hashtagInput) {
      const hashtag = hashtagInput.startsWith('#') ? hashtagInput : `#${hashtagInput}`;
      
      if (!this.hashtags.includes(hashtag)) {
        this.hashtags.push(hashtag);
        this.postForm.patchValue({ hashtags: '' });
      } else {
        this.snackBar.open('Hashtag already added', 'OK', { duration: 2000 });
      }
    }
  }

  removeHashtag(hashtag: string): void {
    this.hashtags = this.hashtags.filter(h => h !== hashtag);
  }

  autoResize(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
  }

  getImageUrl(imagePath: string | null | undefined): string {
    if (!imagePath) return 'assets/default-avatar.png';
    if (imagePath.startsWith('http')) return imagePath;
    const correctedPath = imagePath.replace(/^\/[Uu]ploads\//, '/media/');
    return `${environment.baseUrl}${correctedPath}`;
  }

  createPost(): void {
    if (this.postForm.invalid) {
      this.snackBar.open('Please enter some text to post.', 'OK', { duration: 3000 });
      return;
    }

    this.isCreatingPost = true;
    const request: PostRequest = {
      text: this.postForm.value.text || '',
      visibility: this.postForm.value.visibility || 'PUBLIC',
      taggedUserHandles: this.selectedTags.map(user => user.userHandle),
      hashtags: this.hashtags,
    };
    const image = this.postForm.value.image;

    this.postService.createPost(request, image ?? undefined, undefined).subscribe({
      next: (response) => {
        if (response.status === 'OK') {
          this.postCreated.emit(response.data);
          this.resetForm();
          this.snackBar.open('Post created successfully! 🎉', 'OK', { duration: 3000 });
        } else {
          this.snackBar.open(response.message, 'OK', { duration: 3000 });
        }
        this.isCreatingPost = false;
      },
      error: (err) => {
        this.snackBar.open('Failed to create post. Please try again.', 'OK', { duration: 3000 });
        this.isCreatingPost = false;
      }
    });
  }

  resetForm(): void {
    this.postForm.reset({ visibility: 'PUBLIC', hashtags: '' });
    this.imagePreview = null;
    this.selectedTags = [];
    this.hashtags = [];
    this.searchTerm = '';
    this.searchResults = [];
    this.showTagSearch = false;
    this.showHashtagInput = false;
    
    // Reset textarea height
    const textarea = document.querySelector('.post-textarea') as HTMLTextAreaElement;
    if (textarea) {
      textarea.style.height = 'auto';
    }
  }
}