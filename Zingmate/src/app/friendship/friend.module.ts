import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FriendRoutingModule } from './friend-routing.module';
import { ListRequestComponent } from './list-request/list-request.component';
import { SendRequestComponent } from './send-request/send-request.component';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ListFriendsComponent } from './list-friends/list-friends.component';

import { UsersListComponent } from './users-list/users-list.component';
import { ConfirmDialogComponent } from './components/confirm-dialog/confirm-dialog.component';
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
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { BaseComponent } from './components/base/base.component';
import { FriendsProfileComponent } from './components/profile/friends-profile.component';
import { PostModule } from "../post/post.module";
import { SharedModule } from "../shared/shared.module";


@NgModule({
  declarations: [
    ListRequestComponent,
    SendRequestComponent,
    ListFriendsComponent,
    FriendsProfileComponent,
    UsersListComponent,
    ConfirmDialogComponent,
    SidebarComponent,
    BaseComponent,

  ],
  imports: [
    CommonModule,
    FriendRoutingModule,
    HttpClientModule,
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
    PostModule,
    SharedModule
],
})
export class FriendModule { }
