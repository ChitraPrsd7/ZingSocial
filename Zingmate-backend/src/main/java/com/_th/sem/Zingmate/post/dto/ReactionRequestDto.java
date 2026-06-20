package com._th.sem.Zingmate.post.dto;

import com._th.sem.Zingmate.post.entity.ReactionType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReactionRequestDto {
    private ReactionType type;
}