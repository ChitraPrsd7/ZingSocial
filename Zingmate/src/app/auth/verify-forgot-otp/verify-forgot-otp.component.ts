// src/app/auth/verify-forgot-otp/verify-forgot-otp.component.ts
import { Component, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService, ResetPasswordRequest } from '../auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-verify-forgot-otp',
  standalone: false,
  templateUrl: './verify-forgot-otp.component.html',
  styleUrls: ['./verify-forgot-otp.component.css']
})
export class VerifyForgotOtpComponent implements OnInit {
  form: FormGroup;
  email: string | null = null;
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) {
    this.form = this.fb.group({
      otp: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit() {
    this.email = this.route.snapshot.queryParamMap.get('email');
  }

  onSubmit(): void {
  if (!this.email || this.form.invalid) {
    this.snackBar.open('Please enter a valid OTP and new password.', 'Close', {
      duration: 3000,
      panelClass: ['error-snackbar']
    });
    return;
  }

  this.isLoading = true;

  const body = {
    otp: this.form.value.otp,
    newPassword: this.form.value.newPassword
  };

  this.authService.resetPassword(this.email, body).subscribe({
    next: (res) => {
      this.isLoading = false;
      this.snackBar.open(res.message || 'Password reset successfully!', 'Close', {
        duration: 3000,
        panelClass: ['success-snackbar']
      });
      this.router.navigate(['/auth']);
    },
    error: (err) => {
      this.isLoading = false;
      this.snackBar.open(err.error?.message || 'Invalid OTP or server error.', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
    }
  });
}



  onResendOtp() {
    if (!this.email) {
      this.snackBar.open('No email provided.', 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
      return;
    }

    this.isLoading = true;

    this.authService.resendOtp(this.email, 'reset').subscribe({
      next: (res) => {
        this.isLoading = false;
        this.snackBar.open(res.message || 'New OTP sent to your email!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      },
      error: (err) => {
        this.isLoading = false;
        this.snackBar.open(err.error?.message || 'Failed to resend OTP.', 'Close', {
          duration: 3000,
          panelClass: ['error-snackbar']
        });
      }
    });
  }
}