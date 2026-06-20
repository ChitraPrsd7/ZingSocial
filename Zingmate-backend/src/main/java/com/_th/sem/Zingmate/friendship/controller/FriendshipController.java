package com._th.sem.Zingmate.friendship.controller;

import com._th.sem.Zingmate.common.LoggedInUser;
import com._th.sem.Zingmate.friendship.dto.response.FriendshipResponseDto;
import com._th.sem.Zingmate.friendship.service.FriendshipService;
import com._th.sem.Zingmate.global.BaseController;
import com._th.sem.Zingmate.global.GlobalApiResponse;
import com._th.sem.Zingmate.user.dto.UserSummaryDto;
import com._th.sem.Zingmate.user.entity.Users;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/friendships")
@RequiredArgsConstructor
public class FriendshipController extends BaseController {

    private final FriendshipService friendshipService;
    private final LoggedInUser loggedInUser;

    @PostMapping("/request/{receiverUserHandle}")
    public ResponseEntity<GlobalApiResponse> sendRequest(@PathVariable String receiverUserHandle, @AuthenticationPrincipal Users currentUser) {
        FriendshipResponseDto dto = friendshipService.sendFriendRequest(currentUser, receiverUserHandle);
        return successResponse(dto, "Friend request sent successfully");
    }

    @PostMapping("/accept/{requestId}")
    public ResponseEntity<GlobalApiResponse> acceptRequest(@PathVariable String requestId, @AuthenticationPrincipal Users currentUser) {
        FriendshipResponseDto dto = friendshipService.acceptFriendRequest(currentUser, requestId);
        return successResponse(dto, "Friend request accepted successfully");
    }

    @PostMapping("/decline/{requestId}")
    public ResponseEntity<GlobalApiResponse> declineRequest(@PathVariable String requestId, @AuthenticationPrincipal Users currentUser) {
        FriendshipResponseDto dto = friendshipService.declineFriendRequest(currentUser, requestId);
        return successResponse(dto, "Friend request declined successfully");
    }

    @GetMapping("/friends")
    public ResponseEntity<GlobalApiResponse> getFriends(@AuthenticationPrincipal Users currentUser) {
        List<FriendshipResponseDto> dtos = friendshipService.getFriends(currentUser);
        return successResponse(dtos, "Friends fetched successfully");
    }

    @GetMapping("/requests/incoming")
    public ResponseEntity<GlobalApiResponse> getPendingIncomingRequests(@AuthenticationPrincipal Users currentUser) {
        List<FriendshipResponseDto> dtos = friendshipService.getPendingIncomingRequests(currentUser);
        return successResponse(dtos, "Incoming requests fetched successfully");
    }

    @GetMapping("/requests/outgoing")
    public ResponseEntity<GlobalApiResponse> getPendingOutgoingRequests(@AuthenticationPrincipal Users currentUser) {
        List<FriendshipResponseDto> dtos = friendshipService.getPendingOutgoingRequests(currentUser);
        return successResponse(dtos, "Outgoing requests fetched successfully");
    }

    @DeleteMapping("/friends/{userHandle}")
    public ResponseEntity<GlobalApiResponse> unfriend(@PathVariable String userHandle, @AuthenticationPrincipal Users currentUser) {
        friendshipService.unfriend(currentUser, userHandle);
        return successResponse(null, "Unfriended successfully");
    }

    @PostMapping("/block/{userHandle}")
    public ResponseEntity<GlobalApiResponse> blockUser(@PathVariable String userHandle, @AuthenticationPrincipal Users currentUser) {
        friendshipService.blockUser(currentUser, userHandle);
        return successResponse(null, "User blocked successfully");
    }

    @PostMapping("/unblock/{userHandle}")
    public ResponseEntity<GlobalApiResponse> unblockUser(@PathVariable String userHandle, @AuthenticationPrincipal Users currentUser) {
        friendshipService.unblockUser(currentUser, userHandle);
        return successResponse(null, "User unblocked successfully");
    }

    @PostMapping("/cancel/{requestId}")
    public ResponseEntity<GlobalApiResponse> cancelRequest(@PathVariable String requestId, @AuthenticationPrincipal Users currentUser) {
        friendshipService.cancelFriendRequest(currentUser, requestId);
        return successResponse(null, "Friend request canceled successfully");
    }

    @GetMapping("/blocks")
    public ResponseEntity<GlobalApiResponse> getBlocks(@AuthenticationPrincipal Users currentUser) {
        List<UserSummaryDto> blockedUsers = friendshipService.getBlockedUsers(currentUser);
        return successResponse(blockedUsers, "Blocked users fetched successfully");
    }
}