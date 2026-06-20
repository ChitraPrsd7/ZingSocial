package com._th.sem.Zingmate.post.dto;

import com._th.sem.Zingmate.post.entity.Visibility;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PostRequestDto {
    @NotBlank(message = "Post text cannot be blank")
    @Size(max = 2000, message = "Post text cannot exceed 2000 characters")
    private String text;

    @NotNull(message = "Visibility cannot be null")
    private Visibility visibility = Visibility.PUBLIC;

    private String originalPostId;

    private List<String> taggedUserHandles; // List of user handles to tag

    private List<String> hashtags; // List of hashtags
}