// src/app/auth/verify-otp/verify-otp.component.ts (Unchanged)
import { Component } from '@angular/core';
import { AuthService, AuthResponse } from '../auth.service';
import { Router, ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-verify-otp',
  standalone: false,
  templateUrl: './verify-otp.component.html',
  styleUrls: ['./verify-otp.component.css']
})
export class VerifyOtpComponent {
  otpForm: FormGroup;
  email: string | null = null;
  isLoading: boolean = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private snackBar: MatSnackBar
  ) {
    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]]
    });
  }

  ngOnInit(): void {
    this.email = this.route.snapshot.queryParamMap.get('email');
  }

  onSubmit(): void {
    if (this.otpForm.invalid || !this.email) {
      return;
    }

    this.isLoading = true;

    const otp = this.otpForm.get('otp')?.value;
    const payload = { email: this.email, otp };

    this.authService.verifyOtp(payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        this.snackBar.open(res.message || 'Email verified successfully!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
        this.router.navigate(['/auth']);
      },

      error: (error) => {
        this.isLoading = false;
        this.snackBar.open(error.error?.message || 'Invalid OTP. Please try again.', 'Close', {
          duration: 3000,
          panelClass: ['error-snackbar']     // ✅ optional custom style
        });
      }
    });
  }
}