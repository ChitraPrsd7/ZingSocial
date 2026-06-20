import {
  Component, OnInit, AfterViewInit, OnDestroy,
  ElementRef, ViewChildren, QueryList
} from '@angular/core';
import { ClipsService, Clip, ClipComment } from './clips.service';
import { UserService } from '../user.service';

@Component({
  selector: 'app-clips',
  standalone: false,
  templateUrl: './clips.component.html',
  styleUrls: ['./clips.component.css']
})
export class ClipsComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChildren('videoPlayer') videoPlayers!: QueryList<ElementRef<HTMLVideoElement>>;

  // ─── Feed state ─────────────────────────────────────────────────────────────
  clips: Clip[] = [];
  currentClipIndex = 0;
  isMuted = true;
  isLoading = false;
  isLoadingMore = false;
  loadError: string | null = null;

  // ─── Pagination ─────────────────────────────────────────────────────────────
  currentPage = 0;
  isLastPage = false;
  selectedCategory = '';

  // ─── UI state ───────────────────────────────────────────────────────────────
  showCommentsDrawer = false;
  showUploadModal = false;

  // ─── Comments ───────────────────────────────────────────────────────────────
  activeComments: ClipComment[] = [];
  newCommentText = '';
  isLoadingComments = false;
  isSubmittingComment = false;

  // ─── Upload form ────────────────────────────────────────────────────────────
  uploadCaption = '';
  uploadHashtags = '';
  uploadCategory = 'Lifestyle';
  selectedVideoFile: File | null = null;
  selectedThumbnailFile: File | null = null;
  selectedVideoName: string | null = null;
  selectedThumbnailName: string | null = null;
  isUploading = false;

  readonly categories = [
    'Entertainment', 'Lifestyle', 'Travel', 'Food',
    'Fashion', 'Fitness', 'Music', 'Comedy', 'Education'
  ];

  private observer!: IntersectionObserver;

  constructor(
    private elRef: ElementRef,
    private clipsService: ClipsService,
    public userService: UserService
  ) {}

  ngOnInit() {
    this.loadFeed();
  }

  ngAfterViewInit() {
    this.videoPlayers.changes.subscribe(() => this.registerVideoElements());
  }

  ngOnDestroy() {
    if (this.observer) this.observer.disconnect();
  }

  // ─── Feed loading ─────────────────────────────────────────────────────────

  loadFeed(reset = false) {
    if (reset) {
      this.clips = [];
      this.currentPage = 0;
      this.isLastPage = false;
    }

    this.isLoading = this.clips.length === 0;
    this.isLoadingMore = this.clips.length > 0;
    this.loadError = null;

    this.clipsService.getFeed(this.currentPage, 10, this.selectedCategory || undefined).subscribe({
      next: (feed) => {
        this.clips = reset ? feed.clips : [...this.clips, ...feed.clips];
        this.isLastPage = feed.last;
        this.isLoading = false;
        this.isLoadingMore = false;
        // Re-setup observer after DOM updates
        setTimeout(() => this.setupIntersectionObserver(), 100);
      },
      error: (err) => {
        this.loadError = err.message;
        this.isLoading = false;
        this.isLoadingMore = false;
      }
    });
  }

  loadMoreClips() {
    if (!this.isLastPage && !this.isLoadingMore) {
      this.currentPage++;
      this.loadFeed();
    }
  }

  filterByCategory(category: string) {
    this.selectedCategory = category;
    this.loadFeed(true);
  }

  // ─── Intersection Observer (autoplay) ─────────────────────────────────────

  private setupIntersectionObserver() {
    if (this.observer) this.observer.disconnect();

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) {
            video.play().catch(() => {});
            this.updateCurrentIndexFromElement(video);
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.6 }
    );

    this.registerVideoElements();
  }

  private registerVideoElements() {
    this.videoPlayers?.forEach((ref) => {
      this.observer?.observe(ref.nativeElement);
    });
  }

  private updateCurrentIndexFromElement(video: HTMLVideoElement) {
    const slideId = video.getAttribute('data-id');
    if (slideId) {
      const idx = this.clips.findIndex(c => c.id === slideId);
      if (idx !== -1) {
        this.currentClipIndex = idx;

        // Trigger infinite scroll when approaching end
        if (idx >= this.clips.length - 3) {
          this.loadMoreClips();
        }
      }
    }
  }

  // ─── Gesture action receivers ─────────────────────────────────────────────

  nextVideo() {
    if (this.currentClipIndex < this.clips.length - 1) {
      this.currentClipIndex++;
      this.scrollToClipIndex(this.currentClipIndex);
    }
  }

  prevVideo() {
    if (this.currentClipIndex > 0) {
      this.currentClipIndex--;
      this.scrollToClipIndex(this.currentClipIndex);
    }
  }

  private scrollToClipIndex(index: number) {
    const slides = this.elRef.nativeElement.querySelectorAll('.clip-slide');
    if (slides[index]) {
      slides[index].scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // ─── Like ─────────────────────────────────────────────────────────────────

  toggleLike() {
    const clip = this.clips[this.currentClipIndex];
    if (!clip) return;

    // Optimistic update
    clip.isLiked = !clip.isLiked;
    clip.likes += clip.isLiked ? 1 : -1;

    this.clipsService.toggleLike(clip.id).subscribe({
      next: (updated) => {
        this.clips[this.currentClipIndex] = updated;
      },
      error: () => {
        // Revert on failure
        clip.isLiked = !clip.isLiked;
        clip.likes += clip.isLiked ? 1 : -1;
      }
    });
  }

  // ─── Save ─────────────────────────────────────────────────────────────────

  toggleSave() {
    const clip = this.clips[this.currentClipIndex];
    if (!clip) return;

    // Optimistic update
    clip.isSaved = !clip.isSaved;
    clip.saves += clip.isSaved ? 1 : -1;

    this.clipsService.toggleSave(clip.id).subscribe({
      next: (updated) => {
        this.clips[this.currentClipIndex] = updated;
      },
      error: () => {
        // Revert on failure
        clip.isSaved = !clip.isSaved;
        clip.saves += clip.isSaved ? 1 : -1;
      }
    });
  }

  // ─── Mute ─────────────────────────────────────────────────────────────────

  toggleMute() {
    this.isMuted = !this.isMuted;
    this.videoPlayers.forEach((ref) => {
      ref.nativeElement.muted = this.isMuted;
    });
  }

  // ─── Share ────────────────────────────────────────────────────────────────

  shareClip() {
    const clip = this.clips[this.currentClipIndex];
    if (!clip) return;
    if (navigator.share) {
      navigator.share({
        title: 'Check out this Zing Clip!',
        text: clip.caption,
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
    }
  }

  // ─── Comments ─────────────────────────────────────────────────────────────

  toggleComments() {
    if (this.showCommentsDrawer) {
      this.showCommentsDrawer = false;
      this.activeComments = [];
      return;
    }

    const clip = this.clips[this.currentClipIndex];
    if (!clip) return;

    this.showCommentsDrawer = true;
    this.isLoadingComments = true;

    this.clipsService.getComments(clip.id).subscribe({
      next: (comments) => {
        this.activeComments = comments;
        this.isLoadingComments = false;
      },
      error: () => {
        this.isLoadingComments = false;
      }
    });
  }

  submitComment() {
    const text = this.newCommentText.trim();
    if (!text) return;

    const clip = this.clips[this.currentClipIndex];
    if (!clip) return;

    this.isSubmittingComment = true;

    this.clipsService.addComment(clip.id, text).subscribe({
      next: (comment) => {
        this.activeComments.push(comment);
        clip.commentCount++;
        this.newCommentText = '';
        this.isSubmittingComment = false;
      },
      error: () => {
        this.isSubmittingComment = false;
      }
    });
  }

  // ─── Upload Modal ─────────────────────────────────────────────────────────

  openUpload() {
    this.showUploadModal = true;
  }

  closeUpload() {
    this.showUploadModal = false;
    this.resetUploadForm();
  }

  triggerVideoSelect() {
    document.getElementById('videoFileInput')?.click();
  }

  triggerThumbnailSelect() {
    document.getElementById('thumbnailFileInput')?.click();
  }

  onVideoFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.selectedVideoFile = input.files[0];
      this.selectedVideoName = input.files[0].name;
    }
  }

  onThumbnailFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.selectedThumbnailFile = input.files[0];
      this.selectedThumbnailName = input.files[0].name;
    }
  }

  onUploadSubmit() {
    if (!this.uploadCaption.trim()) {
      alert('Please enter a caption.');
      return;
    }
    if (!this.selectedVideoFile) {
      alert('Please select a video file.');
      return;
    }

    this.isUploading = true;

    const tags = this.uploadHashtags
      .split(/[\s,]+/)
      .filter(t => t.trim())
      .map(t => t.startsWith('#') ? t : '#' + t);

    this.clipsService.uploadClip(
      this.uploadCaption,
      this.uploadCategory,
      tags,
      this.selectedVideoFile,
      this.selectedThumbnailFile ?? undefined
    ).subscribe({
      next: (newClip) => {
        this.clips = [newClip, ...this.clips];
        this.isUploading = false;
        this.closeUpload();
        setTimeout(() => {
          this.currentClipIndex = 0;
          this.scrollToClipIndex(0);
        }, 100);
      },
      error: (err) => {
        alert('Upload failed: ' + err.message);
        this.isUploading = false;
      }
    });
  }

  private resetUploadForm() {
    this.uploadCaption = '';
    this.uploadHashtags = '';
    this.uploadCategory = 'Lifestyle';
    this.selectedVideoFile = null;
    this.selectedThumbnailFile = null;
    this.selectedVideoName = null;
    this.selectedThumbnailName = null;
    this.isUploading = false;
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  formatCount(n: number): string {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
    return n.toString();
  }

  trackByClipId(_: number, clip: Clip): string {
    return clip.id;
  }
}
