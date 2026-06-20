package com._th.sem.Zingmate.gesture.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GesturePreferenceDto {
    private Boolean gestureEnabled;
    private Double confidenceThreshold;
    private Integer cooldownMs;
    private Integer scrollSpeed;
    private String cameraResolution;
    private String customMappings;
}
