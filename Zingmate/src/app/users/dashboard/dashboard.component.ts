import { Component } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  standalone:false,
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent {
  currentRoute: string = '';

  constructor(private router: Router) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.currentRoute = event.urlAfterRedirects.split('/user/').pop() || '';
      }
    });
  }

  navigate(path: string) {
    this.router.navigate([`/user/${path}`]);
  }

  isActive(path: string): boolean {
    return this.currentRoute.includes(path);
  }

  goFriend(){
    this.router.navigate(['/friends']);
  }
}