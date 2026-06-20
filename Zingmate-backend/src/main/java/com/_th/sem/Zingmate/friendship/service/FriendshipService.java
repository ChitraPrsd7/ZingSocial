package com._th.sem.Zingmate.friendship.service;

import com._th.sem.Zingmate.friendship.dto.response.FriendshipResponseDto;
import com._th.sem.Zingmate.user.dto.UserSummaryDto;
import com._th.sem.Zingmate.user.entity.Users;

import java.util.List;

public interface FriendshipService {
    FriendshipResponseDto sendFriendRequest(Users sender, String receiverUserHandle);
    FriendshipResponseDto acceptFriendRequest(Users receiver, String requestId);
    FriendshipResponseDto declineFriendRequest(Users receiver, String requestId);
    void cancelFriendRequest(Users sender, String requestId);
    List<FriendshipResponseDto> getFriends(Users user);
    List<FriendshipResponseDto> getPendingIncomingRequests(Users user);
    List<FriendshipResponseDto> getPendingOutgoingRequests(Users user);
    boolean isFriends(Users u1, Users u2);
    List<Users> getFriendList(Users user);
    long getFriendCount(Users user);
    void unfriend(Users current, String userHandle);
    void blockUser(Users blocker, String blockedUserHandle);
    void unblockUser(Users blocker, String blockedUserHandle);
    boolean isBlockedBy(Users blocker, Users blocked);
    long getMutualFriendsCount(Users u1, Users u2);
    List<UserSummaryDto> getBlockedUsers(Users user);
    UserSummaryDto mapToSummary(Users user);
    UserSummaryDto mapToSummaryWithMutual(Users user, Users currentUser);
    UserSummaryDto mapToSummaryWithLastSeen(Users user, Users currentUser);
    boolean hasRelation(Users u1, Users u2);
}