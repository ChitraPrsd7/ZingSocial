import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ChatComponent } from './chat/chat.component';
import { ProfileComponent } from './profile/profile.component';
// import { MatchComponent } from './match/match.component'; // Smart Match removed
import { FeedComponent } from '../post/components/feed/feed.component';
import { BookAppointmentComponent } from './book-appointment/book-appointment.component';
import { ListAppointmentComponent } from './list-appointment/list-appointment.component';
import { ClipsComponent } from './clips/clips.component';

const routes: Routes = [

   { path: 'chat', component: ChatComponent },  
  {
    path: '',
    component: DashboardComponent,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', component: FeedComponent },
      { path: 'clips', component: ClipsComponent },
              // Chat route
      { path: 'profile', component: ProfileComponent },
      { path: 'profile/:id', component: ProfileComponent }, // Fixed space typo
      { path: 'appointment-book', component: BookAppointmentComponent },
      { path: 'list-appointment', component: ListAppointmentComponent }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class UserRoutingModule { }