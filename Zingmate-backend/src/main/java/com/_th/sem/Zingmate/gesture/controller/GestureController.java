package com._th.sem.Zingmate.gesture.controller;

import com._th.sem.Zingmate.common.LoggedInUser;
import com._th.sem.Zingmate.gesture.dto.GestureLogDto;
import com._th.sem.Zingmate.gesture.dto.GesturePreferenceDto;
import com._th.sem.Zingmate.gesture.service.GestureService;
import com._th.sem.Zingmate.global.BaseController;
import com._th.sem.Zingmate.global.GlobalApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/gesture")
@RequiredArgsConstructor
public class GestureController extends BaseController {

    private final GestureService gestureService;
    private final LoggedInUser loggedInUser;

    @GetMapping("/preferences")
    public ResponseEntity<GlobalApiResponse> getPreferences() {
        String userId = loggedInUser.getLoggedInUser().getId();
        GesturePreferenceDto prefs = gestureService.getPreferences(userId);
        return successResponse(prefs, "Gesture preferences fetched successfully");
    }

    @PutMapping("/preferences")
    public ResponseEntity<GlobalApiResponse> updatePreferences(
            @RequestBody @Valid GesturePreferenceDto dto) {
        String userId = loggedInUser.getLoggedInUser().getId();
        GesturePreferenceDto updated = gestureService.updatePreferences(userId, dto);
        return successResponse(updated, "Gesture preferences updated successfully");
    }

    @PostMapping("/log")
    public ResponseEntity<GlobalApiResponse> logGesture(
            @RequestBody @Valid GestureLogDto dto) {
        String userId = loggedInUser.getLoggedInUser().getId();
        gestureService.logGesture(userId, dto);
        return successResponse(null, "Gesture logged successfully");
    }

    @GetMapping("/analytics")
    public ResponseEntity<GlobalApiResponse> getAnalytics(
            @RequestParam(defaultValue = "7") int days) {
        String userId = loggedInUser.getLoggedInUser().getId();
        Map<String, Object> analytics = gestureService.getAnalytics(userId, days);
        return successResponse(analytics, "Gesture analytics fetched successfully");
    }
}
