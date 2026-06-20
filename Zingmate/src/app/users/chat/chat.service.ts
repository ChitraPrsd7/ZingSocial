// src/app/services/chat.service.ts
import { Injectable, OnDestroy } from '@angular/core';
import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { BehaviorSubject, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';

const API_URL = 'http://localhost:8089';

export interface MessageResponse {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderPhoto: string | null;
  content: string;
  sentAt: string;
  status: 'SENT' | 'DELIVERED' | 'READ';
  isOwn: boolean;
}

export interface ConversationDto {
  id: string;
  otherUserId: string;
  otherUserName: string;
  otherUserHandle: string;
  otherUserPhoto: string | null;
  lastMessageTimeAgo: string;
  isOnline: boolean;
}

@Injectable({ providedIn: 'root' })
export class ChatService implements OnDestroy {
  private client!: Client;
  currentUserId = '';
  private activeConversationId: string | null = null;

  private conversations = new BehaviorSubject<ConversationDto[]>([]);
  conversations$ = this.conversations.asObservable();

  private messages = new BehaviorSubject<MessageResponse[]>([]);
  messages$ = this.messages.asObservable();

  private connected = new BehaviorSubject<boolean>(false);
  connectionStatus$ = this.connected.asObservable();

  isConnected = false;

  constructor(private http: HttpClient) {
    this.connect();
  }

  private connect() {
    const socket = new SockJS(`${API_URL}/ws`);
    this.client = new Client({
      webSocketFactory: () => socket,
      connectHeaders: { Authorization: `Bearer ${localStorage.getItem('token') || ''}` },
      reconnectDelay: 3000,
      debug: () => {}
    });

    this.client.onConnect = () => {
      this.isConnected = true;
      this.connected.next(true);

      this.client.subscribe('/user/queue/messages', (msg: IMessage) => {
        const m: MessageResponse = JSON.parse(msg.body);
        this.handleIncomingMessage(m);
      });

      if (this.activeConversationId) {
        this.subscribeToConversation(this.activeConversationId);
      }
    };

    this.client.onDisconnect = () => {
      this.isConnected = false;
      this.connected.next(false);
    };

    this.client.activate();
  }

  initialize(userId: string) {
    this.currentUserId = userId;
  }

  loadConversations() {
    this.http.get<ConversationDto[]>(`${API_URL}/api/chat/conversations`)
      .subscribe(c => this.conversations.next(c));
  }

  setActiveConversation(convId: string) {
    this.activeConversationId = convId;
    this.messages.next([]);

    if (this.isConnected) {
      this.subscribeToConversation(convId);
    }

    this.http.get<MessageResponse[]>(`${API_URL}/api/chat/${convId}/messages`)
      .subscribe(msgs => {
        const sorted = msgs
          .sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime())
          .map(m => ({ ...m, isOwn: m.senderId === this.currentUserId }));
        this.messages.next(sorted);
      });
  }

  private subscribeToConversation(convId: string) {
    this.client.subscribe(`/topic/chat/${convId}`, (msg: IMessage) => {
      const m: MessageResponse = JSON.parse(msg.body);
      this.handleIncomingMessage(m);
    });
  }

  // FINAL SEND — Optimistic + Never Duplicate
  sendMessage(receiverId: string, content: string) {
    if (!this.isConnected || !content.trim() || !this.activeConversationId) return;

    const tempId = `temp-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const now = new Date();

    const optimisticMessage: MessageResponse = {
      id: tempId,
      conversationId: this.activeConversationId!,
      senderId: this.currentUserId,
      senderName: 'You',
      senderPhoto: null,
      content: content.trim(),
      sentAt: now.toISOString(),
      status: 'SENT',
      isOwn: true
    };

    // Add optimistic message
    this.messages.next([...this.messages.value, optimisticMessage]);

    // Send to server
    this.client.publish({
      destination: '/app/send',
      body: JSON.stringify({ receiverId, content: content.trim() })
    });
  }

  // FINAL INCOMING — Replace temp, ignore if already exists
  private handleIncomingMessage(message: MessageResponse) {
    if (message.conversationId !== this.activeConversationId) {
      this.loadConversations();
      return;
    }

    const current = this.messages.value;

    // 1. If message already exists (by real ID) → ignore
    if (message.id && current.some(m => m.id === message.id)) {
      return;
    }

    // 2. If it's our own message → replace temp one
    if (message.senderId === this.currentUserId) {
      const tempIndex = current.findIndex(m =>
        m.id.startsWith('temp-') &&
        m.content === message.content &&
        Math.abs(new Date(m.sentAt).getTime() - new Date(message.sentAt).getTime()) < 5000
      );

      if (tempIndex !== -1) {
        const updated = [...current];
        updated[tempIndex] = { ...message, isOwn: true };
        this.messages.next(updated);
        return;
      }
    }

    // 3. Otherwise, it's a new message from friend → add
    this.messages.next([...current, { ...message, isOwn: message.senderId === this.currentUserId }]);
    this.loadConversations();
  }

  startConversationWith(id: string) {
    return this.http.get<ConversationDto>(`${API_URL}/api/chat/start/${id}`);
  }

  clearMessages() {
    this.messages.next([]);
    this.activeConversationId = null;
  }

  ngOnDestroy() {
    this.client?.deactivate();
  }
}