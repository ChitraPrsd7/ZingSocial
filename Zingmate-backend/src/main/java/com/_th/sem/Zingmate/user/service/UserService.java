package com._th.sem.Zingmate.user.service;

import com._th.sem.Zingmate.config.FileConfig;
import com._th.sem.Zingmate.user.dto.*;
import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.user.repository.UserRepository;
import com._th.sem.Zingmate.friendship.service.FriendshipService;
import com._th.sem.Zingmate.user.role.Role;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final FileConfig fileConfig;
    private final FriendshipService friendshipService;

    private EntityNotFoundException userNotFoundException(String userHandle) {
        return new EntityNotFoundException("User not found with userHandle: " + userHandle);
    }

    public Users createUser(UserUpdateRequest request) {
        log.info("Creating user: {}", request);
        Users user = new Users();
        user.setEmail(request.getEmail());
        user.setPassword(request.getPassword());
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setDateOfBirth(request.getDateOfBirth());
        user.setGender(request.getGender());
        user.setRole(request.getRole() != null ? request.getRole() : Role.ROLE_USER);
        user.setActive(true);
        user.setVerified(false);
        user.setUserHandle(generateUniqueUserHandle(request.getFirstName() + "." + request.getLastName()));
        user.setProfileLocked(request.getProfileLocked() != null ? request.getProfileLocked() : false);
        user.setShowFriendsPublicly(request.getShowFriendsPublicly() != null ? request.getShowFriendsPublicly() : true);
        user.setOnline(false);
        return userRepository.save(user);
    }

    public Users updateUser(String id, UserUpdateRequest request, MultipartFile profilePicture, MultipartFile coverPhoto) {
        log.info("Updating user with id: {}, request: {}", id, request);
        Users user = userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + id));
        updateUserFields(user, request);
        updateProfilePhotos(user, profilePicture, coverPhoto);
        return userRepository.save(user);
    }

    private void updateUserFields(Users user, UserUpdateRequest request) {
        if (request.getEmail() != null && !user.getEmail().equals(request.getEmail())) {
            if (userRepository.findByEmail(request.getEmail()).isPresent()) {
                throw new IllegalArgumentException("Email is already registered");
            }
            user.setEmail(request.getEmail());
        }
        if (request.getFirstName() != null && request.getLastName() != null) {
            String proposedHandle = request.getFirstName().trim().toLowerCase() + "." + request.getLastName().trim().toLowerCase();
            user.setUserHandle(generateUniqueUserHandle(proposedHandle, user.getUserHandle()));
        }
        user.setFirstName(request.getFirstName() != null ? request.getFirstName() : user.getFirstName());
        user.setLastName(request.getLastName() != null ? request.getLastName() : user.getLastName());
        user.setDateOfBirth(request.getDateOfBirth() != null ? request.getDateOfBirth() : user.getDateOfBirth());
        user.setGender(request.getGender() != null ? request.getGender() : user.getGender());
        if (request.getPassword() != null) user.setPassword(request.getPassword());
        if (request.getRole() != null) user.setRole(request.getRole());
        user.setBio(request.getBio() != null ? request.getBio() : user.getBio());

        boolean locationChanged = false;
        if (request.getLatitude() != null && !request.getLatitude().equals(user.getLatitude())) {
            locationChanged = true;
        }
        if (request.getLongitude() != null && !request.getLongitude().equals(user.getLongitude())) {
            locationChanged = true;
        }
        user.setLatitude(request.getLatitude() != null ? request.getLatitude() : user.getLatitude());
        user.setLongitude(request.getLongitude() != null ? request.getLongitude() : user.getLongitude());
        if (locationChanged) {
            user.setHasRecentLocationChange(true);
        }

        user.setProfileLocked(request.getProfileLocked() != null ? request.getProfileLocked() : user.isProfileLocked());
        user.setAbout(request.getAbout() != null ? request.getAbout() : user.getAbout());
        user.setWorkplace(request.getWorkplace() != null ? request.getWorkplace() : user.getWorkplace());
        user.setCurrentCity(request.getCurrentCity() != null ? request.getCurrentCity() : user.getCurrentCity());
        user.setHometown(request.getHometown() != null ? request.getHometown() : user.getHometown());
        user.setRelationshipStatus(request.getRelationshipStatus() != null ? request.getRelationshipStatus() : user.getRelationshipStatus());
        user.setEducation(request.getEducation() != null ? request.getEducation() : user.getEducation());
        user.setShowFriendsPublicly(request.getShowFriendsPublicly() != null ? request.getShowFriendsPublicly() : user.isShowFriendsPublicly());
        user.setWebsite(request.getWebsite() != null ? request.getWebsite() : user.getWebsite());
        user.setInterests(request.getInterests() != null ? request.getInterests() : user.getInterests());
    }

    private void updateProfilePhotos(Users user, MultipartFile profilePicture, MultipartFile coverPhoto) {
        if (profilePicture != null && !profilePicture.isEmpty()) {
            user.setProfilePicture(uploadFile(profilePicture));
        }
        if (coverPhoto != null && !coverPhoto.isEmpty()) {
            user.setCoverPhoto(uploadFile(coverPhoto));
        }
    }

    private String generateUniqueUserHandle(String proposed, String currentHandle) {
        String handle = proposed;
        int attempt = 0;
        while (userRepository.findByUserHandle(handle).isPresent() && !handle.equals(currentHandle)) {
            attempt++;
            handle = proposed + "_" + (1000 + new Random().nextInt(9000));
            if (attempt > 10) throw new IllegalArgumentException("Unable to generate unique userHandle");
        }
        return handle;
    }

    private String generateUniqueUserHandle(String proposed) {
        return generateUniqueUserHandle(proposed, null);
    }

    public String uploadFile(MultipartFile file) {
        try {
            Path uploadDir = Paths.get(fileConfig.getFilePath());
            if (!Files.exists(uploadDir)) Files.createDirectories(uploadDir);
            String fileName = UUID.randomUUID() + "_" + file.getOriginalFilename();
            Path filePath = uploadDir.resolve(fileName);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);
            return "/Uploads/" + fileName;
        } catch (IOException e) {
            throw new RuntimeException("Failed to upload file", e);
        }
    }

    public Users getUserById(String id) {
        log.info("Fetching user with id: {}", id);
        return userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + id));
    }

    public UserResponseDto getUserResponseById(String id, Users currentUser) {
        Users user = getUserById(id);
        if (friendshipService.isBlockedBy(currentUser, user) || friendshipService.isBlockedBy(user, currentUser)) {
            throw new SecurityException("Access denied");
        }
        boolean isSelf = currentUser.getId().equals(user.getId());
        boolean isFriend = friendshipService.isFriends(currentUser, user);
        int friendCount = (int) friendshipService.getFriendCount(user);
        List<Users> currentFriends = friendshipService.getFriendList(currentUser);
        List<Users> userFriends = friendshipService.getFriendList(user);
        Set<String> currentFriendIds = currentFriends.stream()
                .map(Users::getId)
                .collect(Collectors.toSet());
        List<UserSummaryDto> mutualFriends = isSelf ? new ArrayList<>() : userFriends.stream()
                .filter(f -> currentFriendIds.contains(f.getId()))
                .map(friendshipService::mapToSummary)
                .collect(Collectors.toList());
        long mutualFriendCount = isSelf ? 0 : mutualFriends.size();
        UserResponseDto dto = new UserResponseDto(user, friendCount, mutualFriendCount, mutualFriends);

        if (isSelf || isFriend) {
            dto.setLastSeen(calculateLastSeen(user));
        }

        if (!isSelf && !isFriend) {
            dto.setEmail(null);
            dto.setGender(null);
            dto.setDateOfBirth(null);

            if (user.isProfileLocked()) {
                dto.setMutualFriendCount(0);
                dto.setMutualFriends(null);
                dto.setAbout(null);
                dto.setRelationshipStatus(null);
                dto.setEducation(null);
                dto.setWebsite(null);
                dto.setInterests(null);
            }
        }
        return dto;
    }

    public void deleteUser(String id) {
        log.info("Deleting user with id: {}", id);
        Users user = userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + id));
        userRepository.delete(user);
    }

    public Users getUserByUserHandle(String userHandle) {
        return userRepository.findByUserHandle(userHandle)
                .orElseThrow(() -> userNotFoundException(userHandle));
    }

    public UserProfileResponse getUserProfile(String userHandle, Users currentUser) {
        Users user = getUserByUserHandle(userHandle);

        if (friendshipService.isBlockedBy(currentUser, user) || friendshipService.isBlockedBy(user, currentUser)) {
            throw new SecurityException("Access denied");
        }

        boolean isSelf = currentUser.getId().equals(user.getId());
        boolean isFriend = friendshipService.isFriends(currentUser, user);

        UserProfileResponse response = new UserProfileResponse();
        response.setId(user.getId());
        response.setUserHandle(user.getUserHandle());
        response.setDisplayName(user.getFirstName() + " " + user.getLastName());
        response.setProfilePicture(user.getProfilePicture());
        response.setBio(user.getBio());
        response.setWorkplace(user.getWorkplace());
        response.setCurrentCity(user.getCurrentCity());
        response.setHometown(user.getHometown());
        response.setCoverPhoto(user.getCoverPhoto());
        response.setRole(user.getRole());
        response.setActive(user.isActive());
        response.setVerified(user.isVerified());
        response.setFriendCount((int) friendshipService.getFriendCount(user));
        response.setProfileLocked(user.isProfileLocked());
        response.setShowFriendsPublicly(user.isShowFriendsPublicly());
        response.setAbout(user.getAbout());
        response.setRelationshipStatus(user.getRelationshipStatus());
        response.setEducation(user.getEducation());
        response.setWebsite(user.getWebsite());
        response.setInterests(user.getInterests());

        if (isSelf || isFriend) {
            response.setOnline(user.isOnline());
        }

        if (!isSelf) {
            List<Users> currentFriends = friendshipService.getFriendList(currentUser);
            List<Users> userFriends = friendshipService.getFriendList(user);
            Set<String> currentFriendIds = currentFriends.stream()
                    .map(Users::getId)
                    .collect(Collectors.toSet());
            List<UserSummaryDto> mutualFriends = userFriends.stream()
                    .filter(f -> currentFriendIds.contains(f.getId()))
                    .map(friendshipService::mapToSummary)
                    .collect(Collectors.toList());
            response.setMutualFriendCount(mutualFriends.size());
            response.setMutualFriends(mutualFriends);
        } else {
            response.setMutualFriendCount(0);
            response.setMutualFriends(new ArrayList<>());
        }

        List<Users> friendsList = friendshipService.getFriendList(user);
        if (isSelf) {
            response.setFriends(friendsList.stream()
                    .map(friend -> friendshipService.mapToSummaryWithLastSeen(friend, currentUser))
                    .collect(Collectors.toList()));
        } else if (user.isShowFriendsPublicly()) {
            response.setFriends(friendsList.stream()
                    .map(friendshipService::mapToSummary)
                    .collect(Collectors.toList()));
        } else {
            response.setFriends(response.getMutualFriends());
        }

        if (isSelf || isFriend) {
            response.setPrivateFields(user.getEmail(), user.getDateOfBirth(), user.getGender());
            response.setLastSeen(calculateLastSeen(user));
        }

        if (!isSelf && !isFriend && user.isProfileLocked()) {
            response.setCoverPhoto(null);
            response.setFriendCount(0);
            response.setMutualFriendCount(0);
            response.setMutualFriends(null);
            response.setFriends(null);
            response.setAbout(null);
            response.setRelationshipStatus(null);
            response.setEducation(null);
            response.setWebsite(null);
            response.setInterests(null);
        }

        return response;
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

    /**
     * Enhanced recommendation logic:
     * - New users (0 friends): 12 location-based + mutual friends
     * - Users with 1-14 friends: 12 location-based + mutual friends
     * - Users with 15+ friends: NO location-based, only mutual friends
     * - Users who changed location recently: 5 location-based + mutual friends
     *
     * Privacy: Recommendations do NOT include:
     * - Online status (not friends yet)
     * - Last seen (not friends yet)
     * - Mutual friends list (only count)
     */
    public List<UserSummaryDto> getRecommendedUsers(Users currentUser) {
        List<Users> allUsers = userRepository.findAll();
        List<Users> currentFriends = friendshipService.getFriendList(currentUser);
        Set<String> currentFriendIds = currentFriends.stream()
                .map(Users::getId)
                .collect(Collectors.toSet());

        long friendCount = friendshipService.getFriendCount(currentUser);

        // Determine location-based recommendation limit
        int locationLimit;
        if (friendCount >= 15) {
            locationLimit = 0;
        } else if (currentUser.isHasRecentLocationChange()) {
            locationLimit = 5;
        } else {
            locationLimit = 12;
        }

        // Get mutual friend recommendations
        Set<Users> recommendedMutual = new HashSet<>();
        for (Users friend : currentFriends) {
            List<Users> fofs = friendshipService.getFriendList(friend);
            for (Users fof : fofs) {
                if (fof.getRole() == Role.ROLE_ADMIN) continue;
                if (!fof.getId().equals(currentUser.getId()) &&
                        !currentFriendIds.contains(fof.getId()) &&
                        !friendshipService.hasRelation(currentUser, fof) &&
                        !friendshipService.isBlockedBy(currentUser, fof) &&
                        !friendshipService.isBlockedBy(fof, currentUser)) {
                    recommendedMutual.add(fof);
                }
            }
        }

        // Get location-based recommendations
        List<Users> locationBased = new ArrayList<>();
        if (locationLimit > 0 && currentUser.getLatitude() != null && currentUser.getLongitude() != null) {
            double maxDistance = 50;
            for (Users other : allUsers) {
                if (other.getRole() == Role.ROLE_ADMIN) continue;
                if (other.getLatitude() == null || other.getLongitude() == null) continue;
                if (other.getId().equals(currentUser.getId())) continue;
                if (currentFriendIds.contains(other.getId())) continue;
                if (friendshipService.hasRelation(currentUser, other)) continue;
                if (friendshipService.isBlockedBy(currentUser, other) || friendshipService.isBlockedBy(other, currentUser)) continue;

                double dist = calculateDistance(currentUser.getLatitude(), currentUser.getLongitude(),
                        other.getLatitude(), other.getLongitude());
                if (dist <= maxDistance) {
                    locationBased.add(other);
                }
            }
            Collections.shuffle(locationBased);
            if (locationBased.size() > locationLimit) {
                locationBased = locationBased.subList(0, locationLimit);
            }
        }

        // Create final set for lambda (effectively final)
        final Set<Users> locationBasedSet = new HashSet<>(locationBased);

        // Combine recommendations
        Set<Users> recommended = new HashSet<>();
        recommended.addAll(locationBased);
        recommended.addAll(recommendedMutual);

        // Reset location change flag
        if (currentUser.isHasRecentLocationChange()) {
            currentUser.setHasRecentLocationChange(false);
            userRepository.save(currentUser);
        }

        return recommended.stream()
                .filter(u -> !u.getId().equals(currentUser.getId()))
                .map(u -> {
                    UserSummaryDto dto = new UserSummaryDto();
                    dto.setId(u.getId());
                    dto.setUserHandle(u.getUserHandle());
                    dto.setDisplayName(u.getFirstName() + " " + u.getLastName());
                    dto.setProfilePicture(u.getProfilePicture());
                    dto.setFriendCount((int) friendshipService.getFriendCount(u));

                    // Only include mutual friend COUNT (not the list)
                    long mutualCount = friendshipService.getMutualFriendsCount(u, currentUser);
                    dto.setMutualFriendCount(mutualCount);

                    // DO NOT include online status or last seen for recommendations
                    // These are only for friends
                    dto.setOnline(false);
                    dto.setLastSeen(null);
                    dto.setMutualFriends(null);

                    // Add distance for location-based recommendations
                    if (locationBasedSet.contains(u) && currentUser.getLatitude() != null && u.getLatitude() != null) {
                        double distance = calculateDistance(
                                currentUser.getLatitude(), currentUser.getLongitude(),
                                u.getLatitude(), u.getLongitude()
                        );
                        dto.setDistance(distance);
                    }
                    return dto;
                })
                .collect(Collectors.toList());
    }

    public List<UserSummaryDto> searchUsers(String query, Users currentUser) {
        List<Users> users = query.isBlank() ? userRepository.findAll() : userRepository.searchByQuery(query);
        return users.stream()
                .filter(u -> !u.getId().equals(currentUser.getId()) &&
                        !friendshipService.isBlockedBy(currentUser, u) &&
                        !friendshipService.isBlockedBy(u, currentUser))
                .map(u -> {
                    UserSummaryDto dto = friendshipService.mapToSummaryWithMutual(u, currentUser);
                    dto.setOnline(u.isOnline());
                    dto.setLastSeen(calculateLastSeen(u));
                    return dto;
                })
                .collect(Collectors.toList());
    }

    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371;
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    public PrivateUserResponseDto mapToPrivateDto(Users user) {
        PrivateUserResponseDto dto = new PrivateUserResponseDto();
        dto.setId(user.getId());
        dto.setEmail(user.getEmail());
        dto.setFirstName(user.getFirstName());
        dto.setLastName(user.getLastName());
        dto.setUserHandle(user.getUserHandle());
        dto.setProfilePicture(user.getProfilePicture());
        dto.setBio(user.getBio());
        dto.setCoverPhoto(user.getCoverPhoto());
        dto.setRole(user.getRole());
        dto.setActive(user.isActive());
        dto.setVerified(user.isVerified());
        dto.setGender(user.getGender());
        dto.setDateOfBirth(user.getDateOfBirth());
        dto.setProfileLocked(user.isProfileLocked());
        dto.setOnline(user.isOnline());
        dto.setLastSeen(calculateLastSeen(user));
        dto.setAbout(user.getAbout());
        dto.setWorkplace(user.getWorkplace());
        dto.setCurrentCity(user.getCurrentCity());
        dto.setHometown(user.getHometown());
        dto.setRelationshipStatus(user.getRelationshipStatus());
        dto.setEducation(user.getEducation());
        dto.setShowFriendsPublicly(user.isShowFriendsPublicly());
        dto.setWebsite(user.getWebsite());
        dto.setInterests(user.getInterests());
        return dto;
    }

    public PublicUserResponseDto mapToPublicDto(Users user) {
        PublicUserResponseDto dto = new PublicUserResponseDto();
        dto.setId(user.getId());
        dto.setUserHandle(user.getUserHandle());
        dto.setDisplayName(user.getFirstName() + " " + user.getLastName());
        dto.setProfilePicture(user.getProfilePicture());
        dto.setOnline(user.isOnline());
        return dto;
    }

    public Users setProfileLocked(Users user, boolean locked) {
        log.info("Setting profile lock for user {} to {}", user.getId(), locked);
        user.setProfileLocked(locked);
        return userRepository.save(user);
    }

    public Users setFriendsVisibility(Users user, boolean showPublicly) {
        log.info("Setting friends visibility for user {} to {}", user.getId(), showPublicly);
        user.setShowFriendsPublicly(showPublicly);
        return userRepository.save(user);
    }

    public void setUserOnline(Users user) {
        user.setOnline(true);
        user.setLastActive(LocalDateTime.now());
        userRepository.save(user);
        log.info("User {} is now online", user.getUserHandle());
    }

    public void setUserOffline(Users user) {
        user.setOnline(false);
        user.setLastActive(LocalDateTime.now());
        userRepository.save(user);
        log.info("User {} is now offline", user.getUserHandle());
    }
}