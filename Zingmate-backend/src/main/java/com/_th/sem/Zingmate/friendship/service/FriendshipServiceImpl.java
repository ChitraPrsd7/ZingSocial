package com._th.sem.Zingmate.friendship.service;

import com._th.sem.Zingmate.friendship.dto.response.FriendshipResponseDto;
import com._th.sem.Zingmate.friendship.entity.Block;
import com._th.sem.Zingmate.friendship.entity.Friendship;
import com._th.sem.Zingmate.friendship.entity.FriendshipStatus;
import com._th.sem.Zingmate.friendship.repository.BlockRepository;
import com._th.sem.Zingmate.friendship.repository.FriendshipRepository;
import com._th.sem.Zingmate.user.dto.UserSummaryDto;
import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FriendshipServiceImpl implements FriendshipService {

    private static final Logger log = LoggerFactory.getLogger(FriendshipServiceImpl.class);
    private final FriendshipRepository friendshipRepository;
    private final BlockRepository blockRepository;
    private final UserRepository userRepository;

    @Override
    public boolean isFriends(Users u1, Users u2) {
        if (u1 == null || u2 == null || u1.getId().equals(u2.getId())) {
            return false;
        }
        return friendshipRepository.findFriendshipBetween(u1, u2)
                .map(f -> f.getStatus() == FriendshipStatus.ACCEPTED)
                .orElse(false);
    }

    @Override
    public boolean hasRelation(Users u1, Users u2) {
        if (u1 == null || u2 == null) return false;
        return friendshipRepository.findFriendshipBetween(u1, u2).isPresent();
    }

    @Override
    @Transactional
    public FriendshipResponseDto sendFriendRequest(Users sender, String receiverUserHandle) {
        if (sender == null) throw new IllegalArgumentException("Sender cannot be null");
        Users receiver = userRepository.findByUserHandle(receiverUserHandle)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + receiverUserHandle));
        if (sender.getId().equals(receiver.getId())) throw new IllegalArgumentException("Cannot send friend request to yourself");
        if (isBlockedBy(sender, receiver) || isBlockedBy(receiver, sender)) throw new IllegalStateException("Cannot send friend request due to block");
        if (hasRelation(sender, receiver)) throw new IllegalStateException("Friendship or request already exists");

        Friendship friendship = new Friendship();
        friendship.setSender(sender);
        friendship.setReceiver(receiver);
        friendship.setStatus(FriendshipStatus.PENDING);
        friendship.setCreatedDate(LocalDateTime.now());
        friendship = friendshipRepository.save(friendship);

        friendship = friendshipRepository.findById(friendship.getId())
                .orElseThrow(() -> new IllegalStateException("Failed to retrieve saved friendship"));

        return mapToResponseDto(friendship, sender);
    }

    @Override
    @Transactional
    public FriendshipResponseDto acceptFriendRequest(Users receiver, String requestId) {
        if (receiver == null) throw new IllegalArgumentException("Receiver cannot be null");
        Friendship friendship = friendshipRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Friendship not found: " + requestId));
        if (!friendship.getReceiver().getId().equals(receiver.getId())) throw new SecurityException("Only the receiver can accept the request");
        if (friendship.getStatus() != FriendshipStatus.PENDING) throw new IllegalStateException("Friendship is not pending");

        friendship.setStatus(FriendshipStatus.ACCEPTED);
        friendship = friendshipRepository.save(friendship);

        friendship = friendshipRepository.findById(friendship.getId())
                .orElseThrow(() -> new IllegalStateException("Failed to retrieve saved friendship"));

        return mapToResponseDto(friendship, receiver);
    }

    @Override
    public FriendshipResponseDto declineFriendRequest(Users receiver, String requestId) {
        if (receiver == null) throw new IllegalArgumentException("Receiver cannot be null");
        Friendship friendship = friendshipRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Friendship not found: " + requestId));
        if (!friendship.getReceiver().getId().equals(receiver.getId())) throw new SecurityException("Only the receiver can decline the request");
        FriendshipResponseDto dto = mapToResponseDto(friendship, receiver);
        friendshipRepository.delete(friendship);
        return dto;
    }

    @Override
    public void cancelFriendRequest(Users sender, String requestId) {
        if (sender == null) throw new IllegalArgumentException("Sender cannot be null");
        Friendship friendship = friendshipRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Friendship not found: " + requestId));
        if (!friendship.getSender().getId().equals(sender.getId())) throw new SecurityException("Only the sender can cancel the request");
        if (friendship.getStatus() != FriendshipStatus.PENDING) throw new IllegalStateException("Friendship is not pending");
        friendshipRepository.delete(friendship);
    }

    @Override
    public List<FriendshipResponseDto> getFriends(Users user) {
        if (user == null) throw new IllegalArgumentException("User cannot be null");
        List<Friendship> friendships = friendshipRepository.findFriendsByUser(user);
        return friendships.stream()
                .map(f -> mapToResponseDto(f, user))
                .collect(Collectors.toList());
    }

    @Override
    public List<FriendshipResponseDto> getPendingIncomingRequests(Users user) {
        if (user == null) throw new IllegalArgumentException("User cannot be null");
        return friendshipRepository.findByReceiverAndStatus(user, FriendshipStatus.PENDING).stream()
                .map(f -> mapToResponseDto(f, user))
                .collect(Collectors.toList());
    }

    @Override
    public List<FriendshipResponseDto> getPendingOutgoingRequests(Users user) {
        if (user == null) throw new IllegalArgumentException("User cannot be null");
        return friendshipRepository.findBySenderAndStatus(user, FriendshipStatus.PENDING).stream()
                .map(f -> mapToResponseDto(f, user))
                .collect(Collectors.toList());
    }

    @Override
    public List<Users> getFriendList(Users user) {
        if (user == null) throw new IllegalArgumentException("User cannot be null");
        List<Friendship> friendships = friendshipRepository.findFriendsByUser(user);
        return friendships.stream()
                .map(f -> f.getSender().getId().equals(user.getId()) ? f.getReceiver() : f.getSender())
                .collect(Collectors.toList());
    }

    @Override
    public long getFriendCount(Users user) {
        if (user == null) throw new IllegalArgumentException("User cannot be null");
        return friendshipRepository.findFriendsByUser(user).size();
    }

    @Override
    public void unfriend(Users current, String userHandle) {
        if (current == null) throw new IllegalArgumentException("Current user cannot be null");
        Users other = userRepository.findByUserHandle(userHandle)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userHandle));

        Optional<Friendship> friendship = friendshipRepository.findFriendshipBetween(current, other)
                .or(() -> friendshipRepository.findFriendshipBetween(other, current));

        if (friendship.isPresent() && friendship.get().getStatus() == FriendshipStatus.ACCEPTED) {
            friendshipRepository.delete(friendship.get());
        } else {
            throw new IllegalStateException("No accepted friendship exists with " + userHandle);
        }
    }

    @Override
    public void blockUser(Users blocker, String blockedUserHandle) {
        if (blocker == null) throw new IllegalArgumentException("Blocker cannot be null");
        Users blocked = userRepository.findByUserHandle(blockedUserHandle)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + blockedUserHandle));
        if (blocker.getId().equals(blocked.getId())) throw new IllegalArgumentException("Cannot block yourself");
        if (blockRepository.findByBlockerAndBlocked(blocker, blocked).isPresent()) throw new IllegalStateException("User is already blocked");

        friendshipRepository.findFriendshipBetween(blocker, blocked)
                .or(() -> friendshipRepository.findFriendshipBetween(blocked, blocker))
                .ifPresent(friendshipRepository::delete);

        Block block = new Block();
        block.setBlocker(blocker);
        block.setBlocked(blocked);
        blockRepository.save(block);
    }

    @Override
    public void unblockUser(Users blocker, String blockedUserHandle) {
        if (blocker == null) throw new IllegalArgumentException("Blocker cannot be null");
        Users blocked = userRepository.findByUserHandle(blockedUserHandle)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + blockedUserHandle));
        blockRepository.findByBlockerAndBlocked(blocker, blocked)
                .ifPresent(block -> {
                    blockRepository.delete(block);
                    log.debug("Unblocked user {} by {}", blockedUserHandle, blocker.getId());
                });
    }

    @Override
    public boolean isBlockedBy(Users blocker, Users blocked) {
        if (blocker == null || blocked == null) return false;
        return blockRepository.findByBlockerAndBlocked(blocker, blocked).isPresent();
    }

    @Override
    public long getMutualFriendsCount(Users u1, Users u2) {
        if (u1 == null || u2 == null || u1.getId().equals(u2.getId())) return 0;
        List<Users> friends1 = getFriendList(u1);
        List<Users> friends2 = getFriendList(u2);
        Set<String> friends1Ids = friends1.stream().map(Users::getId).collect(Collectors.toSet());
        return friends2.stream().filter(f -> friends1Ids.contains(f.getId())).count();
    }

    @Override
    public List<UserSummaryDto> getBlockedUsers(Users user) {
        if (user == null) throw new IllegalArgumentException("User cannot be null");
        return blockRepository.findByBlocker(user).stream()
                .map(Block::getBlocked)
                .map(this::mapToSummary)
                .collect(Collectors.toList());
    }

    @Override
    public UserSummaryDto mapToSummary(Users user) {
        if (user == null) throw new IllegalArgumentException("User cannot be null");
        UserSummaryDto dto = new UserSummaryDto();
        dto.setId(user.getId());
        dto.setUserHandle(user.getUserHandle());
        dto.setDisplayName(user.getFirstName() + " " + user.getLastName());
        dto.setProfilePicture(user.getProfilePicture());
        dto.setFriendCount((int) getFriendCount(user));
        dto.setOnline(user.isOnline());
        dto.setLastSeen(calculateLastSeen(user));
        return dto;
    }

    @Override
    public UserSummaryDto mapToSummaryWithMutual(Users user, Users currentUser) {
        if (user == null || currentUser == null) throw new IllegalArgumentException("Users cannot be null");
        UserSummaryDto dto = mapToSummary(user);
        long mutualCount = getMutualFriendsCount(user, currentUser);
        dto.setMutualFriendCount(mutualCount);

        // Get actual mutual friends list
        List<Users> userFriends = getFriendList(user);
        List<Users> currentUserFriends = getFriendList(currentUser);
        Set<String> currentUserFriendIds = currentUserFriends.stream()
                .map(Users::getId)
                .collect(Collectors.toSet());

        List<UserSummaryDto> mutualFriends = userFriends.stream()
                .filter(f -> currentUserFriendIds.contains(f.getId()))
                .map(this::mapToSummary)
                .collect(Collectors.toList());

        dto.setMutualFriends(mutualFriends);
        return dto;
    }

    @Override
    public UserSummaryDto mapToSummaryWithLastSeen(Users user, Users currentUser) {
        if (user == null || currentUser == null) throw new IllegalArgumentException("Users cannot be null");
        UserSummaryDto dto = mapToSummary(user);
        boolean isFriend = isFriends(currentUser, user);
        if (isFriend) {
            dto.setOnline(user.isOnline());
            dto.setLastSeen(calculateLastSeen(user));
        }
        return dto;
    }

    private FriendshipResponseDto mapToResponseDto(Friendship friendship, Users currentUser) {
        if (friendship == null || currentUser == null) throw new IllegalArgumentException("Friendship or current user cannot be null");

        Users other = friendship.getSender().getId().equals(currentUser.getId())
                ? friendship.getReceiver()
                : friendship.getSender();

        long friendCount = getFriendCount(other);
        String ago = calculateAgo(friendship.getCreatedDate());
        long mutualCount = getMutualFriendsCount(currentUser, other);

        FriendshipResponseDto dto = FriendshipResponseDto.fromFriendship(friendship, friendCount, ago);
        dto.setMutualFriendCount(mutualCount);

        // Get mutual friends list
        List<Users> otherFriends = getFriendList(other);
        List<Users> currentUserFriends = getFriendList(currentUser);
        Set<String> currentUserFriendIds = currentUserFriends.stream()
                .map(Users::getId)
                .collect(Collectors.toSet());

        List<UserSummaryDto> mutualFriends = otherFriends.stream()
                .filter(f -> currentUserFriendIds.contains(f.getId()))
                .map(this::mapToSummary)
                .collect(Collectors.toList());

        dto.setMutualFriends(mutualFriends);

        // Set online status and last seen only for accepted friends
        if (friendship.getStatus() == FriendshipStatus.ACCEPTED) {
            dto.setOnline(other.isOnline());
            dto.setLastSeen(calculateLastSeen(other));
        }

        return dto;
    }

    private String calculateAgo(LocalDateTime createdAt) {
        if (createdAt == null) return "Unknown";
        Duration duration = Duration.between(createdAt, LocalDateTime.now());
        if (duration.toDays() == 0) return "Today";
        else if (duration.toDays() < 7) return duration.toDays() + " days ago";
        else return (duration.toDays() / 7) + " weeks ago";
    }

    private String calculateLastSeen(Users user) {
        if (user.isOnline()) return "online";
        LocalDateTime lastActive = user.getLastActive();
        if (lastActive == null) return "offline";
        Duration d = Duration.between(lastActive, LocalDateTime.now());
        if (d.toMinutes() < 1) return "Just now";
        else if (d.toMinutes() < 60) return d.toMinutes() + " minutes ago";
        else if (d.toHours() < 24) return d.toHours() + " hours ago";
        else return d.toDays() + " days ago";
    }
}