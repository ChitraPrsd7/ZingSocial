import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ChatRoutingModule } from './chat-routing.module';
import { ListChatComponent } from './list-chat/list-chat.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { UserChatComponent } from './user-chat/user-chat.component';


@NgModule({
  declarations: [
    ListChatComponent,
    UserChatComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    ChatRoutingModule
  ]
})
export class ChatModule { }
