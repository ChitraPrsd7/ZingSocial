import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { environment } from '../../environment';
import { ChatService, ConversationDto, MessageResponse } from './chat.service';

@Component({
  selector: 'app-chat',
  standalone: false,
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit, AfterViewChecked {

  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  conversations$!: Observable<ConversationDto[]>;
  messages$!: Observable<MessageResponse[]>;

  selectedConversation: ConversationDto | null = null;
  messageText = '';
  isTyping = false;
  private shouldScroll = false;

  constructor(
    private chatService: ChatService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const userId = localStorage.getItem('userId');

    if (userId) {
      this.chatService.initialize(userId);
    }

    this.conversations$ = this.chatService.conversations$;
    this.messages$ = this.chatService.messages$;

    this.chatService.loadConversations();

    this.route.queryParams.subscribe(params => {
      const friendId = params['with'];
      if (friendId) {
        this.startConversationWithFriend(friendId);
      }
    });
  }

  ngAfterViewChecked() {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  startConversationWithFriend(friendId: string) {
    this.chatService.startConversationWith(friendId).subscribe(conv => {
      this.selectConversation(conv);
      this.chatService.loadConversations();
    });
  }

  selectConversation(conv: ConversationDto) {
    this.selectedConversation = conv;
    this.chatService.setActiveConversation(conv.id);
    this.shouldScroll = true;
  }

  sendMessage() {
    if (!this.messageText.trim() || !this.selectedConversation) return;

    const receiverId = this.selectedConversation.otherUserId;
    this.chatService.sendMessage(receiverId, this.messageText);
    this.messageText = '';
    this.shouldScroll = true;
  }

  getImageUrl(photo: string | null | undefined): string {
    if (!photo) return '/assets/default-avatar.png';

    if (photo.startsWith('http')) return photo;

    const fixed = photo.replace(/^\/[Uu]ploads\//, '/media/');
    return `${environment.baseUrl}${fixed}`;
  }

  formatTime(sentAt: string): string {
    const date = new Date(sentAt);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return date.toLocaleDateString();
  }

  private scrollToBottom() {
    try {
      this.messagesContainer.nativeElement.scrollTop =
        this.messagesContainer.nativeElement.scrollHeight;
    } catch {}
  }
}