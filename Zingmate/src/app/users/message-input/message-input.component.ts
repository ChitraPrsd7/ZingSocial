import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'app-message-input',
  standalone: false,
  templateUrl: './message-input.component.html',
  styleUrl: './message-input.component.css'
})
export class MessageInputComponent {

  @Output() sendMessage = new EventEmitter<string>();
  message = '';

  send() {
    if(this.message.trim()) {
      this.sendMessage.emit(this.message);
      this.message = '';
    }
  }
}
