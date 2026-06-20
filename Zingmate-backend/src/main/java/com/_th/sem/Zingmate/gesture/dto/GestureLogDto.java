package com._th.sem.Zingmate.gesture.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GestureLogDto {

    @NotBlank(message = "Gesture type is required")
    private String gestureType;

    private String actionTriggered;
    private Double confidenceScore;
    private String pageContext;
}
