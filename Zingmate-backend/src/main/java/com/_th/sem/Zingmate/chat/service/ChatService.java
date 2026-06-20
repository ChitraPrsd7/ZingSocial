package com._th.sem.Zingmate.chat.service;

import com._th.sem.Zingmate.chat.dto.*;
import com._th.sem.Zingmate.chat.entity.*;
import com._th.sem.Zingmate.chat.repository.*;
import com._th.sem.Zingmate.friendship.service.FriendshipService;
import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.hibernate.Hibernate;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private final ConversationRepository conversationRepo;
    private final MessageRepository messageRepo;
    private final MessageReadRepository readRepo;
    private final UserRepository userRepo;
    private final FriendshipService friendshipService;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Start or retrieve existing conversation between two users.
     * MUST NOT be readOnly = true → we may create a new conversation!
     */
    @Transactional // ← REMOVED readOnly=true → This was the root cause!
    public ConversationDto startOrGetConversation(Users currentUser, String otherUserIdStr) {
        log.info("Starting/getting conversation between {} and {}", currentUser.getId(), otherUserIdStr);

        if (otherUserIdStr == null || otherUserIdStr.trim().isEmpty()) {
            throw new IllegalArgumentException("Other user ID cannot be empty");
        }

        Users otherUser = userRepo.findById(otherUserIdStr)
                .orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + otherUserIdStr));

        if (currentUser.getId().equals(otherUser.getId())) {
            throw new IllegalArgumentException("Cannot chat with yourself");
        }

        boolean areFriends = friendshipService.isFriends(currentUser, otherUser);
        if (!areFriends) {
            log.warn("User {} attempted to chat with non-friend {}", currentUser.getId(), otherUser.getId());
            throw new IllegalStateException("You can only chat with friends! Send them a friend request first.");
        }

        Conversation conversation = getOrCreateConversation(currentUser, otherUser);

        // Force initialization of lazy fields before leaving transaction
        Hibernate.initialize(conversation.getUser1());
        Hibernate.initialize(conversation.getUser2());

        log.info("Conversation {} ready between {} and {}", conversation.getId(), currentUser.getId(), otherUser.getId());

        return ConversationDto.from(conversation, currentUser);
    }

    /**
     * Get or create a conversation between two users (with consistent user ordering)
     */
    @Transactional
    public Conversation getOrCreateConversation(Users user1, Users user2) {
        Optional<Conversation> existing = conversationRepo.findBetween(user1, user2);

        if (existing.isPresent()) {
            return existing.get();
        }

        log.info("Creating new conversation between {} and {}", user1.getId(), user2.getId());

        Conversation conv = new Conversation();

        // Always store users in alphabetical ID order → prevents duplicates
        if (user1.getId().compareTo(user2.getId()) < 0) {
            conv.setUser1(user1);
            conv.setUser2(user2);
        } else {
            conv.setUser1(user2);
            conv.setUser2(user1);
        }

        conv.setLastMessageAt(LocalDateTime.now());

        // saveAndFlush = save + immediate commit → safer than manual flush/refresh
        return conversationRepo.saveAndFlush(conv);
    }

    /**
     * Send a message
     */
    @Transactional
    public void sendMessage(Users sender, MessageRequest request) {
        if (request.getContent() == null || request.getContent().trim().isEmpty()) {
            throw new IllegalArgumentException("Message content cannot be empty");
        }

        Users receiver = userRepo.findById(request.getReceiverId())
                .orElseThrow(() -> new IllegalArgumentException("Receiver not found: " + request.getReceiverId()));

        if (!friendshipService.isFriends(sender, receiver)) {
            throw new IllegalStateException("You can only message friends!");
        }

        Conversation conv = getOrCreateConversation(sender, receiver);

        Message message = new Message();
        message.setConversation(conv);
        message.setSender(sender);
        message.setContent(request.getContent().trim());
        message.setFileUrl(request.getFileUrl());
        message.setFileType(request.getFileType());
        message.setDuration(request.getDuration());
        message.setStatus(Message.MessageStatus.DELIVERED);

        message = messageRepo.save(message);

        // Update conversation timestamp
        conv.setLastMessageAt(LocalDateTime.now());
        conversationRepo.save(conv);

        log.info("Message {} sent in conversation {}", message.getId(), conv.getId());

        // Send to both copies
        MessageResponse senderResponse = MessageResponse.from(message, sender);
        senderResponse.setOwn(true);

        MessageResponse receiverResponse = MessageResponse.from(message, receiver);
        receiverResponse.setOwn(false);

        messagingTemplate.convertAndSend("/topic/chat/" + conv.getId(), senderResponse);
        messagingTemplate.convertAndSendToUser(receiver.getId(), "/queue/messages", receiverResponse);
        messagingTemplate.convertAndSendToUser(sender.getId(), "/queue/messages", senderResponse);
    }

    /**
     * Get all conversations for a user
     */
    @Transactional(readOnly = true)
    public List<ConversationDto> getConversations(Users user) {
        log.info("Fetching conversations for user {}", user.getId());

        List<Conversation> conversations = conversationRepo
                .findAllByUserOrderByLastMessageAtDesc(user);

        // Initialize lazy relations inside transaction
        conversations.forEach(conv -> {
            Hibernate.initialize(conv.getUser1());
            Hibernate.initialize(conv.getUser2());
        });

        return conversations.stream()
                .map(c -> ConversationDto.from(c, user))
                .collect(Collectors.toList());
    }

    /**
     * Get messages + auto mark as read
     */
    @Transactional
    public List<MessageResponse> getMessages(String conversationId, Users user, int page) {
        Conversation conv = conversationRepo.findById(conversationId)
                .orElseThrow(() -> new IllegalArgumentException("Conversation not found: " + conversationId));

        if (!conv.getUser1().equals(user) && !conv.getUser2().equals(user)) {
            throw new SecurityException("Access denied to conversation");
        }

// FIXED – extract content from Page
        List<Message> messages = messageRepo.findActiveByConversation(conv, PageRequest.of(page, 30))
                .getContent();  // ← this gives you List<Message>

        return messages.stream().map(m -> {
            MessageResponse resp = MessageResponse.from(m, user);
            resp.setOwn(m.getSender().equals(user));

            // Mark as read if incoming
            if (!m.getSender().equals(user) && m.getStatus() != Message.MessageStatus.READ) {
                m.setStatus(Message.MessageStatus.READ);
                messageRepo.save(m);

                MessageRead read = new MessageRead();
                read.setMessage(m);
                read.setUser(user);
                readRepo.save(read);

                messagingTemplate.convertAndSend("/topic/chat/" + conv.getId() + "/read", m.getId());
            }

            return resp;
        }).collect(Collectors.toList());
    }
}