import { Component, Input, Output, EventEmitter } from '@angular/core';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  children?: NavItem[];
}

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent {
   @Input() isOpen = true;
  @Output() sidebarToggled = new EventEmitter<boolean>();

  navItems: NavItem[] = [
    { label: 'Home', icon: 'home', route: '/friends/home' },
    { label: 'Connection Requests', icon: 'mail', route: '/friends/requests' },
    { label: 'All Connections', icon: 'people', route: '/friends/list-users' }
  ];

  toggleSidebar(): void {
    this.isOpen = !this.isOpen;
    this.sidebarToggled.emit(this.isOpen);
  }

}