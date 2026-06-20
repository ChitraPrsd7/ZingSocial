package com._th.sem.Zingmate.clips.dto;

import lombok.Data;

import java.util.List;

/**
 * Wrapper returned by the paginated feed endpoint.
 *
 * JSON:
 * {
 *   "clips": [...],
 *   "page": 0,
 *   "size": 10,
 *   "totalElements": 47,
 *   "totalPages": 5,
 *   "last": false
 * }
 */
@Data
public class ClipFeedResponseDto {

    private List<ClipResponseDto> clips;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private boolean last;
}
