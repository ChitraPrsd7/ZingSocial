import { Component } from '@angular/core';

@Component({
  selector: 'app-base',
  standalone:false,
  templateUrl: './base.component.html',
  styleUrls: ['./base.component.css']
})
export class BaseComponent {
 sidebarOpen = true;

  onSidebarToggle(isOpen: boolean): void {
    this.sidebarOpen = isOpen;
  }
}