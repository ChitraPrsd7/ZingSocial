package com._th.sem.Zingmate.user.controller;

import com._th.sem.Zingmate.common.LoggedInUser;
import com._th.sem.Zingmate.global.BaseController;
import com._th.sem.Zingmate.global.GlobalApiResponse;
import com._th.sem.Zingmate.user.dto.UserUpdateRequest;
import com._th.sem.Zingmate.user.dto.UserResponseDto;
import com._th.sem.Zingmate.user.dto.UserSummaryDto;
import com._th.sem.Zingmate.user.service.UserService;
import com._th.sem.Zingmate.user.repository.UserRepository;
import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.friendship.service.FriendshipService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/users")
public class UserController extends BaseController {
    private static final String USER = "User";
    @Autowired
    private UserService userService;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private LoggedInUser loggedInUser;
    @Autowired
    private FriendshipService friendshipService;

    @Operation(summary = "Get logged-in user", security = @SecurityRequirement(name = "bearerAuth"))
    @GetMapping("/me")
    public ResponseEntity<GlobalApiResponse> getLoggedInUser(@AuthenticationPrincipal Users currentUser) {
        if (currentUser == null) {
            return errorResponse(org.springframework.http.HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
        }
        UserResponseDto dto = userService.getUserResponseById(currentUser.getId(), currentUser);
        return successResponse(dto, USER + " fetched successfully");
    }

    @Operation(summary = "Get user by ID", security = @SecurityRequirement(name = "bearerAuth"))
    @GetMapping("/{id}")
    public ResponseEntity<GlobalApiResponse> getUserById(@PathVariable String id, @AuthenticationPrincipal Users currentUser) {
        UserResponseDto dto = userService.getUserResponseById(id, currentUser);
        return successResponse(dto, USER + " fetched successfully");
    }

    @Operation(summary = "Update user by ID", security = @SecurityRequirement(name = "bearerAuth"))
    @PutMapping(value = "/{id}", consumes = {"multipart/form-data"})
    public ResponseEntity<GlobalApiResponse> updateUser(
            @PathVariable String id,
            @RequestPart("userData") UserUpdateRequest userUpdateRequest,
            @RequestPart(value = "profilePicture", required = false) MultipartFile profilePicture,
            @RequestPart(value = "coverPhoto", required = false) MultipartFile coverPhoto) {
        String email = loggedInUser.getLoggedInUser().getEmail();
        if (!userRepository.findByEmail(email).get().getId().equals(id)) {
            throw new RuntimeException("You can only update your own profile");
        }
        Users updatedUser = userService.updateUser(id, userUpdateRequest, profilePicture, coverPhoto);
        int friendCount = (int) friendshipService.getFriendCount(updatedUser);
        long mutualFriendCount = 0;
        List<UserSummaryDto> mutualFriends = new ArrayList<>();
        return successResponse(new UserResponseDto(updatedUser, friendCount, mutualFriendCount, mutualFriends), USER + " updated successfully");
    }

    @Operation(summary = "Update user location", security = @SecurityRequirement(name = "bearerAuth"))
    @PutMapping("/location")
    public ResponseEntity<GlobalApiResponse> updateLocation(
            @RequestBody Map<String, Double> location,
            @AuthenticationPrincipal Users currentUser) {
        Double latitude = location.get("latitude");
        Double longitude = location.get("longitude");

        if (latitude == null || longitude == null) {
            throw new IllegalArgumentException("Latitude and longitude are required");
        }

        UserUpdateRequest request = new UserUpdateRequest();
        request.setLatitude(latitude);
        request.setLongitude(longitude);

        Users updatedUser = userService.updateUser(currentUser.getId(), request, null, null);
        int friendCount = (int) friendshipService.getFriendCount(updatedUser);
        UserResponseDto responseDto = new UserResponseDto(updatedUser, friendCount, 0, new ArrayList<>());

        return successResponse(responseDto, "Location updated successfully");
    }

    @Operation(summary = "Delete user by ID", security = @SecurityRequirement(name = "bearerAuth"))
    @DeleteMapping("/{id}")
    public ResponseEntity<GlobalApiResponse> deleteUser(@PathVariable String id) {
        String email = loggedInUser.getLoggedInUser().getEmail();
        if (!userRepository.findByEmail(email).get().getId().equals(id)) {
            throw new RuntimeException("You can only delete your own profile");
        }
        userService.deleteUser(id);
        return successResponse(null, USER + " deleted successfully");
    }

    @Operation(summary = "Get user profile by userHandle", security = @SecurityRequirement(name = "bearerAuth"))
    @GetMapping("/profile/{userHandle}")
    public ResponseEntity<GlobalApiResponse> getUserProfile(@PathVariable String userHandle, @AuthenticationPrincipal Users currentUser) {
        return successResponse(userService.getUserProfile(userHandle, currentUser), "Profile fetched successfully");
    }

    @Operation(summary = "Get recommended users", security = @SecurityRequirement(name = "bearerAuth"))
    @GetMapping("/recommended")
    public ResponseEntity<GlobalApiResponse> getRecommended(@AuthenticationPrincipal Users currentUser) {
        return successResponse(userService.getRecommendedUsers(currentUser), "Recommended users fetched successfully");
    }

    @Operation(summary = "Search users by query (empty for all)", security = @SecurityRequirement(name = "bearerAuth"))
    @GetMapping("/search")
    public ResponseEntity<GlobalApiResponse> searchUsers(@RequestParam(defaultValue = "") String query, @AuthenticationPrincipal Users currentUser) {
        return successResponse(userService.searchUsers(query, currentUser), "Users fetched successfully");
    }

    @Operation(summary = "Set profile lock status", security = @SecurityRequirement(name = "bearerAuth"))
    @PutMapping("/profile-lock")
    public ResponseEntity<GlobalApiResponse> setProfileLocked(
            @RequestBody Map<String, Boolean> request,
            @AuthenticationPrincipal Users currentUser) {
        Boolean locked = request.get("locked");
        if (locked == null) {
            throw new IllegalArgumentException("Lock status must be provided");
        }
        Users updatedUser = userService.setProfileLocked(currentUser, locked);
        int friendCount = (int) friendshipService.getFriendCount(updatedUser);
        long mutualFriendCount = 0;
        List<UserSummaryDto> mutualFriends = new ArrayList<>();
        UserResponseDto responseDto = new UserResponseDto(updatedUser, friendCount, mutualFriendCount, mutualFriends);
        return successResponse(responseDto, "Profile lock status updated successfully");
    }

    @Operation(summary = "Set friends list visibility (show publicly or mutual only)", security = @SecurityRequirement(name = "bearerAuth"))
    @PutMapping("/friends-visibility")
    public ResponseEntity<GlobalApiResponse> setFriendsVisibility(
            @RequestBody Map<String, Boolean> request,
            @AuthenticationPrincipal Users currentUser) {
        Boolean showPublicly = request.get("showPublicly");
        if (showPublicly == null) {
            throw new IllegalArgumentException("Friends visibility status must be provided");
        }
        Users updatedUser = userService.setFriendsVisibility(currentUser, showPublicly);
        int friendCount = (int) friendshipService.getFriendCount(updatedUser);
        long mutualFriendCount = 0;
        List<UserSummaryDto> mutualFriends = new ArrayList<>();
        UserResponseDto responseDto = new UserResponseDto(updatedUser, friendCount, mutualFriendCount, mutualFriends);
        return successResponse(responseDto, "Friends visibility updated successfully");
    }

    @Operation(summary = "Set online status", security = @SecurityRequirement(name = "bearerAuth"))
    @PostMapping("/online-status")
    public ResponseEntity<GlobalApiResponse> setOnlineStatus(
            @RequestBody Map<String, Boolean> request,
            @AuthenticationPrincipal Users currentUser) {
        Boolean online = request.get("online");
        if (online == null) {
            throw new IllegalArgumentException("Online status must be provided");
        }

        if (online) {
            userService.setUserOnline(currentUser);
        } else {
            userService.setUserOffline(currentUser);
        }

        return successResponse(null, "Online status updated successfully");
    }

    @Operation(summary = "Logout user", security = @SecurityRequirement(name = "bearerAuth"))
    @PostMapping("/logout")
    public ResponseEntity<GlobalApiResponse> logout(@AuthenticationPrincipal Users currentUser) {
        userService.setUserOffline(currentUser);
        return successResponse(null, "Logged out successfully");
    }
}