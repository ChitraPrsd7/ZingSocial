import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { UserRoutingModule } from './user-routing.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ChatComponent } from './chat/chat.component';
import { ProfileComponent } from './profile/profile.component';
import { HomeComponent } from './home/home.component';
// import { MatchComponent } from './match/match.component'; // Smart Match removed
import { SwipeCardComponent } from './swipe-card/swipe-card.component';
import { MatchCardComponent } from './match-card/match-card.component';
import { MessageInputComponent } from './message-input/message-input.component';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';
import { ClipsComponent } from './clips/clips.component';

import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRippleModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';
import { ImageCropperComponent } from "ngx-image-cropper";
import { PostModule } from '../post/post.module';
import { ListAppointmentComponent } from './list-appointment/list-appointment.component';
import { BookAppointmentComponent } from './book-appointment/book-appointment.component';
import { SharedModule } from "../shared/shared.module";







@NgModule({
  declarations: [
      DashboardComponent,
        ChatComponent,
        ProfileComponent,
        HomeComponent,
        //         MatchComponent, // Smart Match removed
        SwipeCardComponent,
        MatchCardComponent,
        MessageInputComponent,
        ConfirmDialogComponent,
        ListAppointmentComponent,
        BookAppointmentComponent,
        ClipsComponent


  ],
  imports: [
    CommonModule,
    UserRoutingModule,
    ReactiveFormsModule,
    FormsModule,
    MatSnackBarModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTabsModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatRippleModule,
    MatTooltipModule,
    MatDividerModule,
    MatMenuModule,
    ImageCropperComponent,
    PostModule,
    SharedModule
]
})
export class UserModule { }
