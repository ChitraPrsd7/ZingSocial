import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, finalize, throwError } from 'rxjs';
import { ImageCroppedEvent } from 'ngx-image-cropper';
import { Post, ApiResponse } from '../../post/models/post.model';
import { PostService } from '../../post/service/post.service';
import { UserProfile, UserSummary, UserService } from '../user.service';
import { ClipsService, Clip } from '../clips/clips.service';

@Component({
  selector: 'app-profile',
  standalone: false,
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
  user: UserProfile | null = null;
  friends: UserSummary[] = [];
  posts: Post[] = []; // Ensure initialized as empty array
  pendingPosts: Post[] = [];
  profileForm: FormGroup;
  isLoading = false;
  postsLoading = false;
  editMode = false;
  bioEditMode = false;
  tempBio = '';
  activeTab = 0; // 0: Posts, 1: Photos, 2: Pending Tags, 3: Clips
  profilePictureFile: File | null = null;
  coverPhotoFile: File | null = null;
  isProfileLocked = false;
  imageChangedEvent: any = null;
  croppedProfileImage: string | null = null;
  croppedCoverImage: string | null = null;
  showProfileCropper = false;
  showCoverCropper = false;
  hasMorePosts = true;
  currentPage = 0;
  postsPerPage = 10;

  // Zing Clips properties
  userClips: Clip[] = [];
  clipsLoading = false;
  selectedWatchClip: Clip | null = null;
  watchClipMuted = true;

  constructor(
    private userService: UserService,
    private postService: PostService,
    private fb: FormBuilder,
    private snackBar: MatSnackBar,
    private clipsService: ClipsService
  ) {
    this.profileForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      dateOfBirth: ['', Validators.required],
      gender: ['', Validators.required],
      workplace: [''],
      currentCity: [''],
      hometown: [''],
      relationshipStatus: [''],
      education: [''],
      website: ['', Validators.pattern('https?://.+')],
      interests: [''],
      profilePicture: [''],
      coverPhoto: ['']
    });
  }

  ngOnInit(): void {
    this.loadUserProfile();
    this.loadFriends();
    this.loadPendingTags();
  }

  private loadUserProfile(): void {
    this.isLoading = true;
    this.userService.getLoggedInUser().pipe(
      finalize(() => this.isLoading = false),
      catchError(error => {
        this.showError(error.message || 'Failed to load profile');
        return throwError(() => error);
      })
    ).subscribe(user => {
      this.user = user;
      this.isProfileLocked = user.profileLocked ?? false;
      this.resetForm();
      this.loadUserClips();
      if (user.userHandle) {
        this.loadUserPosts();
      } else {
        this.showError('User handle not available');
        this.posts = [];
      }
    });
  }

  private loadFriends(): void {
    this.userService.getFriends().pipe(
      catchError(error => {
        this.showError(error.message || 'Failed to load friends');
        return throwError(() => error);
      })
    ).subscribe(friends => {
      this.friends = friends;
    });
  }

  private loadPendingTags(): void {
    this.postService.getPendingTaggedPosts().pipe(
      catchError(error => {
        this.showError(error.message || 'Failed to load pending tags');
        return throwError(() => error);
      })
    ).subscribe(res => {
      this.pendingPosts = res.data || [];
    });
  }

  loadUserPosts(loadMore: boolean = false): void {
    if (this.postsLoading || (!loadMore && this.posts.length > 0)) return;

    this.postsLoading = true;
    const userHandle = this.user?.userHandle;
    if (!userHandle) {
      this.postsLoading = false;
      this.showError('User handle not available');
      this.posts = [];
      return;
    }

    console.log('Fetching posts for userHandle:', userHandle, 'Page:', this.currentPage, 'Limit:', this.postsPerPage);
    this.postService.getUserPosts(userHandle, this.currentPage, this.postsPerPage).pipe(
      catchError(error => {
        this.showError(error.message || 'Failed to load posts');
        this.posts = [];
        return throwError(() => error);
      }),
      finalize(() => {
        this.postsLoading = false;
      })
    ).subscribe((res: ApiResponse<Post[]>) => {
      console.log('Full response:', res);
      if (res.status === 'OK') {
        const newPosts = res.data || [];
        console.log('Loaded posts:', newPosts);
        this.posts = loadMore ? [...this.posts, ...newPosts] : newPosts;
        this.hasMorePosts = newPosts.length === this.postsPerPage;
        if (this.user) {
          this.user.postsCount = newPosts.length; // Simplified count since no total is provided
        }
      } else {
        this.posts = [];
        this.showError(res.message || 'Failed to load posts');
      }
    });
  }

  onLoadMorePosts(): void {
    this.currentPage++;
    this.loadUserPosts(true);
  }

  approvePending(postId: string): void {
    this.postService.approveTag(postId).subscribe({
      next: () => {
        this.showSuccess('Tag approved!');
        this.pendingPosts = this.pendingPosts.filter(p => p.id !== postId);
      },
      error: () => this.showError('Failed to approve tag')
    });
  }

  rejectPending(postId: string): void {
    this.postService.rejectTag(postId).subscribe({
      next: () => {
        this.showSuccess('Tag rejected!');
        this.pendingPosts = this.pendingPosts.filter(p => p.id !== postId);
      },
      error: () => this.showError('Failed to reject tag')
    });
  }

  toggleEditMode(): void {
    this.editMode = !this.editMode;
    if (!this.editMode) {
      this.showProfileCropper = false;
      this.showCoverCropper = false;
      this.resetForm();
      this.profilePictureFile = null;
      this.coverPhotoFile = null;
      this.croppedProfileImage = null;
      this.croppedCoverImage = null;
      this.imageChangedEvent = null;
    }
  }

  startEditBio(): void {
    this.bioEditMode = true;
    this.tempBio = this.user?.bio || '';
  }

  cancelEditBio(): void {
    this.bioEditMode = false;
    this.tempBio = '';
  }

  saveBio(): void {
    if (!this.user) return;

    this.isLoading = true;
    this.userService.updateUser(this.user.id, { bio: this.tempBio }).pipe(
      finalize(() => this.isLoading = false),
      catchError(error => {
        this.showError(error.message || 'Failed to update bio');
        return throwError(() => error);
      })
    ).subscribe(user => {
      this.user = user;
      this.bioEditMode = false;
      this.showSuccess('Bio updated successfully!');
    });
  }

  onSubmit(): void {
    if (this.profileForm.invalid || !this.user) {
      this.profileForm.markAllAsTouched();
      this.showError('Please fill in all required fields correctly');
      return;
    }

    this.isLoading = true;
    const updatedData: Partial<UserProfile> = {
      firstName: this.profileForm.value.firstName,
      lastName: this.profileForm.value.lastName,
      dateOfBirth: this.profileForm.value.dateOfBirth,
      gender: this.profileForm.value.gender,
      workplace: this.profileForm.value.workplace,
      currentCity: this.profileForm.value.currentCity,
      hometown: this.profileForm.value.hometown,
      relationshipStatus: this.profileForm.value.relationshipStatus,
      education: this.profileForm.value.education,
      website: this.profileForm.value.website,
      interests: this.profileForm.value.interests
    };

    this.userService.updateUser(
      this.user.id,
      updatedData,
      this.profilePictureFile || undefined,
      this.coverPhotoFile || undefined
    ).pipe(
      finalize(() => this.isLoading = false),
      catchError(error => {
        this.showError(error.message || 'Failed to update profile');
        return throwError(() => error);
      })
    ).subscribe(user => {
      this.user = user;
      this.isProfileLocked = user.profileLocked ?? false;
      this.showSuccess('Profile updated successfully!');
      this.toggleEditMode();
      this.loadUserPosts();
    });
  }

  resetForm(): void {
    if (!this.user) return;

    this.profileForm.patchValue({
      firstName: this.user.firstName || '',
      lastName: this.user.lastName || '',
      dateOfBirth: this.user.dateOfBirth || '',
      gender: this.user.gender || '',
      workplace: this.user.workplace || '',
      currentCity: this.user.currentCity || '',
      hometown: this.user.hometown || '',
      relationshipStatus: this.user.relationshipStatus || '',
      education: this.user.education || '',
      website: this.user.website || '',
      interests: this.user.interests || '',
      profilePicture: this.getImageUrl(this.user.profilePicture),
      coverPhoto: this.getCoverImageUrl(this.user.coverPhoto)
    });

    this.profilePictureFile = null;
    this.coverPhotoFile = null;
    this.croppedProfileImage = null;
    this.croppedCoverImage = null;
    this.profileForm.markAsUntouched();
  }

  onProfilePictureSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      if (file.size > 5 * 1024 * 1024) {
        this.showError('Profile picture must be less than 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        this.showError('Profile picture must be an image');
        return;
      }
      this.imageChangedEvent = event;
      this.showProfileCropper = true;
      this.showCoverCropper = false;
    }
  }

  onCoverPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      if (file.size > 5 * 1024 * 1024) {
        this.showError('Cover photo must be less than 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        this.showError('Cover photo must be an image');
        return;
      }
      this.imageChangedEvent = event;
      this.showCoverCropper = true;
      this.showProfileCropper = false;
    }
  }

  profileImageCropped(event: ImageCroppedEvent): void {
    if (event.blob) {
      this.croppedProfileImage = event.base64 || null;
      this.profileForm.patchValue({ profilePicture: this.croppedProfileImage });
      this.profilePictureFile = new File([event.blob], 'profile-picture.jpg', { type: 'image/jpeg' });
    }
  }

  coverImageCropped(event: ImageCroppedEvent): void {
    if (event.blob) {
      this.croppedCoverImage = event.base64 || null;
      this.profileForm.patchValue({ coverPhoto: this.croppedCoverImage });
      this.coverPhotoFile = new File([event.blob], 'cover-photo.jpg', { type: 'image/jpeg' });
    }
  }

  cancelCrop(type: 'profile' | 'cover'): void {
    if (type === 'profile') {
      this.showProfileCropper = false;
      this.croppedProfileImage = null;
      this.profilePictureFile = null;
      this.profileForm.patchValue({ profilePicture: this.getImageUrl(this.user?.profilePicture) });
    } else {
      this.showCoverCropper = false;
      this.croppedCoverImage = null;
      this.coverPhotoFile = null;
      this.profileForm.patchValue({ coverPhoto: this.getCoverImageUrl(this.user?.coverPhoto) });
    }
    this.imageChangedEvent = null;
  }

  getFieldError(fieldName: string): string | null {
    const field = this.profileForm.get(fieldName);
    if (field?.invalid && field.touched) {
      if (field.errors?.['required']) return `${this.getFieldLabel(fieldName)} is required`;
      if (field.errors?.['minlength']) return `${this.getFieldLabel(fieldName)} must be at least ${field.errors['minlength'].requiredLength} characters`;
      if (field.errors?.['pattern']) return `${this.getFieldLabel(fieldName)} must be a valid URL`;
    }
    return null;
  }

  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      firstName: 'First name',
      lastName: 'Last name',
      dateOfBirth: 'Date of birth',
      gender: 'Gender',
      workplace: 'Workplace',
      currentCity: 'Current city',
      hometown: 'Hometown',
      relationshipStatus: 'Relationship status',
      education: 'Education',
      website: 'Website',
      interests: 'Interests'
    };
    return labels[fieldName] || fieldName;
  }

  getImageUrl(path: string | null | undefined): string {
    if (!path) return '/assets/default-avatar.png';
    if (path.startsWith('http')) return path;
    return this.userService.getImageUrl(path) || '/assets/default-avatar.png';
  }

  getCoverImageUrl(path: string | null | undefined): string {
    if (!path) return '/assets/default-cover.png';
    if (path.startsWith('http')) return path;
    return this.userService.getImageUrl(path) || '/assets/default-cover.png';
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  }

  toggleFriendVisibility(): void {
    if (!this.user) return;

    const newValue = !this.user.showFriendsPublicly;
    this.userService.updateUser(this.user.id, { showFriendsPublicly: newValue }).pipe(
      catchError(error => {
        this.showError('Failed to update privacy settings');
        return throwError(() => error);
      })
    ).subscribe(user => {
      this.user = user;
      this.showSuccess(`Friends are now ${newValue ? 'public' : 'private'}`);
    });
  }

  toggleProfileLock(): void {
    if (!this.user) return;

    const newStatus = !this.isProfileLocked;
    this.userService.setProfileLock(newStatus).pipe(
      catchError(error => {
        this.showError('Failed to update profile lock status');
        return throwError(() => error);
      })
    ).subscribe(updatedUser => {
      this.user = updatedUser;
      this.isProfileLocked = updatedUser.profileLocked ?? false;
      this.showSuccess(`Profile ${newStatus ? 'locked' : 'unlocked'} successfully`);
    });
  }

  formatGender(gender: string | undefined): string {
    if (!gender) return '';
    switch (gender.toUpperCase()) {
      case 'MALE': return 'Male';
      case 'FEMALE': return 'Female';
      case 'OTHER': return 'Other';
      default: return gender;
    }
  }

  addToStory(): void {
    this.showInfo('Add to Story feature coming soon!');
  }

  search(): void {
    this.showInfo('Search feature coming soon!');
  }

  archive(): void {
    this.showInfo('Archive feature coming soon!');
  }

  trackByPostId(_index: number, post: Post): string {
    return post.id;
  }

  onPostUpdated(): void {
    this.currentPage = 0;
    this.loadUserPosts();
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['success-snackbar']
    });
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['error-snackbar']
    });
  }

  private showInfo(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['info-snackbar']
    });
  }

  // ─── User Clips Methods ───────────────────────────────────────────────────

  formatCount(n: number | undefined): string {
    if (!n) return '0';
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
    return n.toString();
  }

  loadUserClips(): void {
    if (!this.user) return;
    this.clipsLoading = true;
    this.clipsService.getClipsByUser(this.user.id).subscribe({
      next: (clips) => {
        this.userClips = clips;
        this.clipsLoading = false;
      },
      error: (err) => {
        console.error('Failed to load user clips:', err);
        this.clipsLoading = false;
      }
    });
  }

  openWatchClip(clip: Clip): void {
    this.selectedWatchClip = clip;
    this.watchClipMuted = true;
  }

  closeWatchClip(): void {
    this.selectedWatchClip = null;
  }

  toggleWatchClipMute(): void {
    this.watchClipMuted = !this.watchClipMuted;
  }

  deleteUserClip(clipId: string): void {
    if (!confirm('Are you sure you want to delete this clip?')) return;
    this.clipsService.deleteClip(clipId).subscribe({
      next: () => {
        this.showSuccess('Clip deleted successfully!');
        this.userClips = this.userClips.filter(c => c.id !== clipId);
        this.closeWatchClip();
      },
      error: (err) => {
        this.showError(err.message || 'Failed to delete clip');
      }
    });
  }
}