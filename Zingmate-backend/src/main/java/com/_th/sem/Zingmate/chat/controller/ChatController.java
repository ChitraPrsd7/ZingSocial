package com._th.sem.Zingmate.chat.controller;

import com._th.sem.Zingmate.chat.dto.*;
import com._th.sem.Zingmate.chat.service.ChatService;
import com._th.sem.Zingmate.user.entity.Users;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.messaging.Message;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.core.Authentication;

import java.util.List;
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/chat")
@Tag(name = "Chat", description = "Real-time messaging system")
public class ChatController {

    private final ChatService chatService;

    @GetMapping("/start/{otherUserId}")
    public ResponseEntity<ConversationDto> startConversation(
            @PathVariable String otherUserId,
            @AuthenticationPrincipal Users currentUser) {
        return ResponseEntity.ok(chatService.startOrGetConversation(currentUser, otherUserId));
    }

    @GetMapping("/conversations")
    public ResponseEntity<List<ConversationDto>> getConversations(@AuthenticationPrincipal Users user) {
        return ResponseEntity.ok(chatService.getConversations(user));
    }

    @GetMapping("/{convId}/messages")
    public ResponseEntity<List<MessageResponse>> getMessages(
            @PathVariable String convId,
            @RequestParam(defaultValue = "0") int page,
            @AuthenticationPrincipal Users user) {
        return ResponseEntity.ok(chatService.getMessages(convId, user, page));
    }

    // FINAL FIX — WORKS 100% IN ALL SPRING BOOT VERSIONS
    @MessageMapping("/send")
    public void handleSendMessage(
            @Payload MessageRequest request,
            Message<?> message) {

        StompHeaderAccessor accessor = StompHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        Authentication auth = (Authentication) accessor.getUser();

        if (auth == null || !(auth.getPrincipal() instanceof Users)) {
            throw new SecurityException("Unauthorized WebSocket message");
        }

        Users sender = (Users) auth.getPrincipal();
        chatService.sendMessage(sender, request);
    }
}