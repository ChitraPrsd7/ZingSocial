// app-header.component.ts
import { Component, HostListener, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { environment } from '../../environment';
import { UserProfile, UserService, UserSummary } from '../../users/user.service';

@Component({
  selector: 'app-header',
  standalone: false,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit {
  searchQueryControl = new FormControl('');
  searchResults: UserSummary[] = [];
  isSearchOpen = false;
  loading = false;

  currentUser: UserProfile | null = null;
  unreadMessages = 0;
  notifications = 5;
  baseUrl = environment.baseUrl;

  constructor(
    private router: Router,
    private userService: UserService,
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    this.loadCurrentUser();
    this.setupSearch();
  }

  loadCurrentUser(): void {
    this.userService.getLoggedInUser().subscribe({
      next: (user) => this.currentUser = user,
      error: () => console.error('Failed to load user')
    });
  }

  setupSearch() {
    this.searchQueryControl.valueChanges.pipe(
      debounceTime(250),
      distinctUntilChanged()
    ).subscribe(query => {
      if (query && query.trim()) {
        this.loading = true;
        this.searchUsers(query);
      } else {
        this.searchResults = [];
        this.loading = false;
      }
    });
  }

  toggleSearch() {
    this.isSearchOpen = !this.isSearchOpen;
    if (!this.isSearchOpen) {
      this.searchQueryControl.setValue('');
      this.searchResults = [];
    }
  }

  searchUsers(query: string) {
    this.userService.searchUsers(query).subscribe({
      next: (data) => {
        this.searchResults = data;
        this.loading = false;
      },
      error: () => {
        this.searchResults = [];
        this.loading = false;
      }
    });
  }

  selectUser(userId: string) {
    this.router.navigate(['/friends/profile', userId]);
    this.toggleSearch();
  }

  navigateHome(): void {
    this.router.navigate(['/user/home']);
  }

  goToProfile(): void {
    if (this.currentUser) {
      this.router.navigate(['/friends/profile', this.currentUser.id]);
    }
  }
  navigateToProfile
(): void {
    if (this.currentUser) {
      this.router.navigate(['/user/profile', this.currentUser.id]);
    }
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.snackBar.open('Logged out successfully', 'Close', { duration: 3000 });
        this.router.navigate(['/auth']);
      }
    });
  }

  getImageUrl(imagePath: string | null | undefined): string {
    if (!imagePath) return '/assets/default-avatar.png';
    if (imagePath.startsWith('http')) return imagePath;
    return `${environment.baseUrl}${imagePath.replace(/^\/[Uu]ploads\//, '/media/')}`;
  }

  @HostListener('document:click', ['$event'])
  clickedOutside(event: Event) {
    const target = event.target as HTMLElement;
    if (!target.closest('.search-container') && this.isSearchOpen) {
      this.toggleSearch();
    }
  }
}
