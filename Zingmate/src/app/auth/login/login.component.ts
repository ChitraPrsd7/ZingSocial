import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, AuthResponse, RegisterRequest, RegisterResponse } from '../auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserService } from '../../users/user.service';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  signupForm!: FormGroup;
  showSignupForm: boolean = false;

  currentYear = new Date().getFullYear();
  months = [
    { value: 1, name: 'Jan' }, { value: 2, name: 'Feb' }, { value: 3, name: 'Mar' },
    { value: 4, name: 'Apr' }, { value: 5, name: 'May' }, { value: 6, name: 'Jun' },
    { value: 7, name: 'Jul' }, { value: 8, name: 'Aug' }, { value: 9, name: 'Sep' },
    { value: 10, name: 'Oct' }, { value: 11, name: 'Nov' }, { value: 12, name: 'Dec' }
  ];
  days = Array.from({ length: 31 }, (_, i) => i + 1);
  years = Array.from({ length: 100 }, (_, i) => this.currentYear - i);

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private userService: UserService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.initLoginForm();
    this.initSignupForm();
    this.setDefaultBirthday();
  }

  private initLoginForm(): void {
    this.loginForm = this.fb.group({
      email: ['', [
        Validators.required,
        Validators.email,
        Validators.pattern('^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,4}$')
      ]],
      password: ['', [Validators.required, Validators.minLength(8)]]
    });
  }

  private initSignupForm(): void {
    this.signupForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2), Validators.pattern(/^[a-zA-Z\s]*$/)]],
      lastName: ['', [Validators.required, Validators.minLength(2), Validators.pattern(/^[a-zA-Z\s]*$/)]],
      email: ['', [
        Validators.required,
        Validators.email,
        Validators.pattern('^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,4}$')
      ]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      birthMonth: [null, Validators.required],
      birthDay: [null, Validators.required],
      birthYear: [null, Validators.required],
      gender: ['', Validators.required]
    });
  }

  private setDefaultBirthday(): void {
    const today = new Date();
    this.signupForm.patchValue({
      birthMonth: today.getMonth() + 1,
      birthDay: today.getDate(),
      birthYear: today.getFullYear() - 18
    });
  }

  onLogin(): void {
    if (this.loginForm.invalid) {
      this.markFormFieldsAsTouched(this.loginForm);
      this.snackBar.open('Please enter valid credentials', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
      return;
    }

    const { email, password } = this.loginForm.value;

    this.authService.login(email, password).subscribe({
      next: (res) => {
        localStorage.setItem('token', res.data.accessToken || '');
        localStorage.setItem('email', res.data.email);
        localStorage.setItem('userId', res.data.id.toString());

        this.snackBar.open('Login successful!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });

        // Only ask once per session
        if (!localStorage.getItem('locationPermissionAsked')) {
          this.requestLocationPermission();
        }

        this.router.navigate(['/user/home']);
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Invalid email or password', 'Close', {
          duration: 4000,
          panelClass: ['error-snackbar']
        });
      }
    });
  }

  onSignup(): void {
    if (this.signupForm.invalid) {
      this.markFormFieldsAsTouched(this.signupForm);
      this.snackBar.open('Please fill out all fields correctly', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
      return;
    }

    const f = this.signupForm.value;
    const dob = `${f.birthYear}-${String(f.birthMonth).padStart(2, '0')}-${String(f.birthDay).padStart(2, '0')}`;

    const payload: RegisterRequest = {
      firstName: f.firstName.trim(),
      lastName: f.lastName.trim(),
      email: f.email.trim(),
      password: f.password,
      dateOfBirth: dob,
      gender: f.gender
    };

    this.authService.register(payload).subscribe({
      next: (res) => {
        this.snackBar.open(res.message || 'Registration successful!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });

        setTimeout(() => {
          this.router.navigate(['auth/verify-otp'], { queryParams: { email: f.email } });
        }, 2000);
      },
      error: (err) => {
        this.snackBar.open(err.error?.message || 'Registration failed. Please try again.', 'Close', {
          duration: 4000,
          panelClass: ['error-snackbar']
        });
      }
    });
  }

  private requestLocationPermission(): void {
    if (!navigator.geolocation) {
      localStorage.setItem('locationPermissionAsked', 'true');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        this.userService.updateUserLocation(latitude, longitude).subscribe({
          next: () => {
            localStorage.setItem('locationPermissionAsked', 'true');
            this.snackBar.open('Location enabled — better friend suggestions!', 'Close', {
              duration: 4000,
              panelClass: ['success-snackbar']
            });
          },
          error: () => {
            localStorage.setItem('locationPermissionAsked', 'true');
          }
        });
      },
      () => {
        localStorage.setItem('locationPermissionAsked', 'true');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  toggleSignupForm(): void {
    this.showSignupForm = !this.showSignupForm;
    if (this.showSignupForm) {
      this.loginForm.reset();
      this.setDefaultBirthday();
    } else {
      this.signupForm.reset();
    }
  }

  private markFormFieldsAsTouched(form: FormGroup): void {
    Object.values(form.controls).forEach(control => control.markAsTouched());
  }

  getErrorMessage(controlName: string, form: FormGroup): string {
    const control = form.get(controlName);
    if (control?.errors) {
      if (control.errors['required']) return `${controlName} is required.`;
      if (control.errors['email']) return 'Please enter a valid email address.';
      if (control.errors['minlength']) return 'Minimum length is 8 characters.';
      if (control.errors['pattern']) {
        if (controlName.includes('Name')) return 'Name must contain only letters.';
        return 'Invalid input format.';
      }
    }
    return '';
  }
}