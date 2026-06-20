package com._th.sem.Zingmate.chat.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class MessageRequest {

    @JsonProperty("receiverId")
    private String receiverId;

    @JsonProperty("content")
    private String content;

    @JsonProperty("fileUrl")
    private String fileUrl;

    @JsonProperty("fileType")
    private String fileType;

    @JsonProperty("duration")
    private Integer duration;
}