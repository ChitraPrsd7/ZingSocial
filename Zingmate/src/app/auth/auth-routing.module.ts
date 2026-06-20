import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { VerifyOtpComponent } from './verify-otp/verify-otp.component';
import { ForgetPasswordComponent } from './forget-password/forget-password.component';
import { VerifyForgotOtpComponent } from './verify-forgot-otp/verify-forgot-otp.component';


const routes: Routes = [
  { path: '', component: LoginComponent },

  { path: 'register', component: RegisterComponent },
 { path: 'verify-otp', component: VerifyOtpComponent },


  { path: 'forgot-password', component: ForgetPasswordComponent },
  { path: 'verify-forgot-otp', component: VerifyForgotOtpComponent },
  

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AuthRoutingModule { }
