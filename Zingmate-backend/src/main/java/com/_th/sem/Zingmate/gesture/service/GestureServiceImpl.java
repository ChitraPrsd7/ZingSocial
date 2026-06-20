package com._th.sem.Zingmate.gesture.service;

import com._th.sem.Zingmate.gesture.dto.GestureLogDto;
import com._th.sem.Zingmate.gesture.dto.GesturePreferenceDto;
import com._th.sem.Zingmate.gesture.entity.GestureLog;
import com._th.sem.Zingmate.gesture.entity.GesturePreference;
import com._th.sem.Zingmate.gesture.repository.GestureLogRepository;
import com._th.sem.Zingmate.gesture.repository.GesturePreferenceRepository;
import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.user.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class GestureServiceImpl implements GestureService {

    private final GesturePreferenceRepository preferenceRepository;
    private final GestureLogRepository logRepository;
    private final UserRepository userRepository;

    private static final Set<String> VALID_GESTURES = Set.of(
            "open_palm", "closed_fist", "thumbs_up", "thumbs_down",
            "peace_sign", "point_up", "point_right", "point_left",
            "pinch", "wave"
    );

    @Override
    @Transactional(readOnly = true)
    public GesturePreferenceDto getPreferences(String userId) {
        Users user = findUser(userId);
        GesturePreference pref = preferenceRepository.findByUser(user)
                .orElseGet(() -> createDefaultPreferences(user));
        return mapToDto(pref);
    }

    @Override
    @Transactional
    public GesturePreferenceDto updatePreferences(String userId, GesturePreferenceDto dto) {
        Users user = findUser(userId);
        GesturePreference pref = preferenceRepository.findByUser(user)
                .orElseGet(() -> createDefaultPreferences(user));

        if (dto.getGestureEnabled() != null) pref.setGestureEnabled(dto.getGestureEnabled());
        if (dto.getConfidenceThreshold() != null) pref.setConfidenceThreshold(dto.getConfidenceThreshold());
        if (dto.getCooldownMs() != null) pref.setCooldownMs(dto.getCooldownMs());
        if (dto.getScrollSpeed() != null) pref.setScrollSpeed(dto.getScrollSpeed());
        if (dto.getCameraResolution() != null) pref.setCameraResolution(dto.getCameraResolution());
        if (dto.getCustomMappings() != null) pref.setCustomMappings(dto.getCustomMappings());

        GesturePreference saved = preferenceRepository.save(pref);
        log.info("Updated gesture preferences for user: {}", userId);
        return mapToDto(saved);
    }

    @Override
    @Async
    @Transactional
    public void logGesture(String userId, GestureLogDto dto) {
        if (!VALID_GESTURES.contains(dto.getGestureType())) {
            log.warn("Invalid gesture type received: {}", dto.getGestureType());
            return;
        }

        Users user = findUser(userId);
        GestureLog gestureLog = GestureLog.builder()
                .user(user)
                .gestureType(dto.getGestureType())
                .actionTriggered(dto.getActionTriggered())
                .confidenceScore(dto.getConfidenceScore())
                .pageContext(dto.getPageContext())
                .timestamp(LocalDateTime.now())
                .build();

        logRepository.save(gestureLog);
        log.debug("Logged gesture: {} for user: {}", dto.getGestureType(), userId);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getAnalytics(String userId, int days) {
        LocalDateTime since = LocalDateTime.now().minusDays(days);
        Map<String, Object> analytics = new LinkedHashMap<>();

        // Total gesture count
        Long totalCount = logRepository.countTotalGesturesSince(userId, since);
        analytics.put("totalGestures", totalCount != null ? totalCount : 0L);
        analytics.put("periodDays", days);

        // Gesture type breakdown
        List<Object[]> typeCounts = logRepository.countByGestureTypeSince(userId, since);
        List<Map<String, Object>> gestureBreakdown = typeCounts.stream()
                .map(row -> {
                    Map<String, Object> entry = new LinkedHashMap<>();
                    entry.put("gestureType", row[0]);
                    entry.put("count", row[1]);
                    return entry;
                })
                .collect(Collectors.toList());
        analytics.put("gestureBreakdown", gestureBreakdown);

        // Daily usage
        List<Object[]> dailyCounts = logRepository.countDailyGesturesSince(userId, since);
        List<Map<String, Object>> dailyUsage = dailyCounts.stream()
                .map(row -> {
                    Map<String, Object> entry = new LinkedHashMap<>();
                    entry.put("date", row[0].toString());
                    entry.put("count", row[1]);
                    return entry;
                })
                .collect(Collectors.toList());
        analytics.put("dailyUsage", dailyUsage);

        // Most used gesture
        if (!typeCounts.isEmpty()) {
            analytics.put("mostUsedGesture", typeCounts.get(0)[0]);
        }

        return analytics;
    }

    private Users findUser(String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + userId));
    }

    private GesturePreference createDefaultPreferences(Users user) {
        GesturePreference pref = GesturePreference.builder()
                .user(user)
                .gestureEnabled(false)
                .confidenceThreshold(0.85)
                .cooldownMs(800)
                .scrollSpeed(400)
                .cameraResolution("640x480")
                .build();
        return preferenceRepository.save(pref);
    }

    private GesturePreferenceDto mapToDto(GesturePreference pref) {
        return GesturePreferenceDto.builder()
                .gestureEnabled(pref.getGestureEnabled())
                .confidenceThreshold(pref.getConfidenceThreshold())
                .cooldownMs(pref.getCooldownMs())
                .scrollSpeed(pref.getScrollSpeed())
                .cameraResolution(pref.getCameraResolution())
                .customMappings(pref.getCustomMappings())
                .build();
    }
}
