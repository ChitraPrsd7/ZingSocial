package com._th.sem.Zingmate.post.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum Visibility {
    PUBLIC,
    FRIENDS,
    PRIVATE;

    @JsonCreator
    public static Visibility fromString(String value) {
        if (value == null) {
            return PUBLIC;
        }
        try {
            return valueOf(value.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid visibility value: " + value);
        }
    }

    @JsonValue
    public String getValue() {
        return name();
    }
}