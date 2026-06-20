package com._th.sem.Zingmate.user.dto;

import com._th.sem.Zingmate.user.role.Role;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class UserDto {
    private String id;
    private String email;
    private String firstName;
    private String lastName;
    private LocalDate dateOfBirth;
    private String gender;
    private String profilePicture;
    private LocalDateTime createdDate;
    private String username;
    private Role role;
}