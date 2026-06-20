import { Component } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: false,
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css'
})
export class LandingComponent {
  loginForm!:FormGroup;
  signupForm!:FormGroup;

  constructor(private fb: FormBuilder, private router: Router) { }


  ngOnInit(){
    this.loginForm = this.fb.group({
      email: [''],
      password: ['']
    })
  }
 
  onLogin(){
    console.log(this.loginForm.value);
     this.router.navigate(['/user']); 

  }
  



}
