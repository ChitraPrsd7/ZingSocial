// src/app/auth/forget-password/forget-password.component.ts
import { Component } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-forget-password',
  standalone: false,
  templateUrl: './forget-password.component.html',
  styleUrls: ['./forget-password.component.css']
})
export class ForgetPasswordComponent {
  form: FormGroup;
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar   // 👈 inject snackbar
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  onSubmit() {
    if (this.form.invalid) return;

    this.isLoading = true;

    const email = this.form.value.email;

    this.authService.forgotPassword(email).subscribe({
      next: (res) => {
        this.isLoading = false;

        // ✅ Show info message
        this.snackBar.open(res.message || 'OTP sent to your email!', 'Close', {
          duration: 3000,
          panelClass: ['info-snackbar']
        });

        this.router.navigate(['/auth/verify-forgot-otp'], { queryParams: { email } });
      },
      error: (err) => {
        this.isLoading = false;


        this.snackBar.open(err.error?.message || 'Something went wrong.', 'Close', {
          duration: 4000,
          panelClass: ['error-snackbar']
        });
      }
    });
  }
}