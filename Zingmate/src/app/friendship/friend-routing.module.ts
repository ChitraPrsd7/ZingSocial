import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ListRequestComponent } from './list-request/list-request.component';
import { ListFriendsComponent } from './list-friends/list-friends.component';
import { UsersListComponent } from './users-list/users-list.component';

import { BaseComponent } from './components/base/base.component';
import { FriendsProfileComponent } from './components/profile/friends-profile.component';

const routes: Routes = [
  {
    path: '',
    component: BaseComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'home'
      },
      {
        path: 'home',
        component: ListFriendsComponent
      },
      {
        path: 'requests',
        component: ListRequestComponent
      },
      {
        path: 'list-users',
        component: UsersListComponent
      },
      {
        path: 'profile/:id',
        component: FriendsProfileComponent
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FriendRoutingModule { }