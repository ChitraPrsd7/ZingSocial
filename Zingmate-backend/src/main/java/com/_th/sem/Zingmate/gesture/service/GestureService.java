package com._th.sem.Zingmate.gesture.service;

import com._th.sem.Zingmate.gesture.dto.GestureLogDto;
import com._th.sem.Zingmate.gesture.dto.GesturePreferenceDto;

import java.util.Map;

public interface GestureService {
    GesturePreferenceDto getPreferences(String userId);
    GesturePreferenceDto updatePreferences(String userId, GesturePreferenceDto dto);
    void logGesture(String userId, GestureLogDto dto);
    Map<String, Object> getAnalytics(String userId, int days);
}
