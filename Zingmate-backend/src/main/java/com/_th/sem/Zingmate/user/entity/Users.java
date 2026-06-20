package com._th.sem.Zingmate.user.entity;

import com._th.sem.Zingmate.user.role.Role;
import jakarta.persistence.*;
import org.hibernate.annotations.Proxy;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Collections;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "users", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"email"}),
        @UniqueConstraint(columnNames = {"user_handle"})
})
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})  // This fixes all LazyInitializationException in JSON
@Proxy(lazy = false)                                            // This prevents Hibernate from ever making lazy proxies
public class Users implements UserDetails {

  @Id
  private String id = UUID.randomUUID().toString();

  @Column(nullable = false, unique = true)
  private String email;

  @Column(nullable = false)
  private String password;

  @Column(name = "user_handle", nullable = false, unique = true)
  private String userHandle;

  private String firstName;
  private String lastName;

  @Column(name = "date_of_birth")
  private LocalDate dateOfBirth;

  private String gender;
  private String profilePicture;

  @Column(nullable = false)
  private LocalDateTime createdDate;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private Role role = Role.ROLE_USER;

  private boolean active = true;
  private boolean verified = false;

  private String otp;

  @Column(name = "otp_requested_time")
  private LocalDateTime otpRequestedTime;

  private String resetOtp;

  @Column(name = "reset_otp_expiry")
  private LocalDateTime resetOtpExpiry;

  private String bio;
  private String coverPhoto;
  private Double latitude;
  private Double longitude;

  @Column(name = "last_active")
  private LocalDateTime lastActive;

  private boolean profileLocked = false;

  @Column(name = "is_online")
  private boolean isOnline = false;

  @Column(length = 1000)
  private String about;

  private String workplace;

  @Column(name = "current_city")
  private String currentCity;

  @Column(name = "hometown")
  private String hometown;

  @Column(name = "relationship_status")
  private String relationshipStatus;

  @Column(length = 500)
  private String education;

  @Column(name = "show_friends_publicly")
  private boolean showFriendsPublicly = true;

  @Column(name = "website")
  private String website;

  @Column(length = 500)
  private String interests;

  private boolean hasRecentLocationChange = false;

  // Constructors
  public Users() {}

  @PrePersist
  public void prePersist() {
    if (createdDate == null) {
      createdDate = LocalDateTime.now();
    }
  }

  // UserDetails methods
  @Override
  public Collection<? extends GrantedAuthority> getAuthorities() {
    return Collections.singletonList(new SimpleGrantedAuthority(role.name()));
  }

  @Override
  public String getPassword() {
    return password;
  }

  @Override
  public String getUsername() {
    return email;
  }

  @Override
  public boolean isAccountNonExpired() {
    return true;
  }

  @Override
  public boolean isAccountNonLocked() {
    return !profileLocked;
  }

  @Override
  public boolean isCredentialsNonExpired() {
    return true;
  }

  @Override
  public boolean isEnabled() {
    return active && verified;
  }

  // equals & hashCode
  @Override
  public boolean equals(Object o) {
    if (this == o) return true;
    if (o == null || getClass() != o.getClass()) return false;
    Users users = (Users) o;
    return Objects.equals(id, users.id);
  }

  @Override
  public int hashCode() {
    return Objects.hash(id);
  }

  // All Getters and Setters
  public String getId() { return id; }
  public void setId(String id) { this.id = id; }

  public String getEmail() { return email; }
  public void setEmail(String email) { this.email = email; }

  public void setPassword(String password) { this.password = password; }

  public String getFirstName() { return firstName; }
  public void setFirstName(String firstName) { this.firstName = firstName; }

  public String getLastName() { return lastName; }
  public void setLastName(String lastName) { this.lastName = lastName; }

  public String getUserHandle() { return userHandle; }
  public void setUserHandle(String userHandle) { this.userHandle = userHandle; }

  public LocalDate getDateOfBirth() { return dateOfBirth; }
  public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }

  public String getGender() { return gender; }
  public void setGender(String gender) { this.gender = gender; }

  public String getProfilePicture() { return profilePicture; }
  public void setProfilePicture(String profilePicture) { this.profilePicture = profilePicture; }

  public LocalDateTime getCreatedDate() { return createdDate; }
  public void setCreatedDate(LocalDateTime createdDate) { this.createdDate = createdDate; }

  public Role getRole() { return role; }
  public void setRole(Role role) { this.role = role; }

  public boolean isActive() { return active; }
  public void setActive(boolean active) { this.active = active; }

  public boolean isVerified() { return verified; }
  public void setVerified(boolean verified) { this.verified = verified; }

  public String getOtp() { return otp; }
  public void setOtp(String otp) { this.otp = otp; }

  public LocalDateTime getOtpRequestedTime() { return otpRequestedTime; }
  public void setOtpRequestedTime(LocalDateTime otpRequestedTime) { this.otpRequestedTime = otpRequestedTime; }

  public String getResetOtp() { return resetOtp; }
  public void setResetOtp(String resetOtp) { this.resetOtp = resetOtp; }

  public LocalDateTime getResetOtpExpiry() { return resetOtpExpiry; }
  public void setResetOtpExpiry(LocalDateTime resetOtpExpiry) { this.resetOtpExpiry = resetOtpExpiry; }

  public String getBio() { return bio; }
  public void setBio(String bio) { this.bio = bio; }

  public String getCoverPhoto() { return coverPhoto; }
  public void setCoverPhoto(String coverPhoto) { this.coverPhoto = coverPhoto; }

  public Double getLatitude() { return latitude; }
  public void setLatitude(Double latitude) { this.latitude = latitude; }

  public Double getLongitude() { return longitude; }
  public void setLongitude(Double longitude) { this.longitude = longitude; }

  public LocalDateTime getLastActive() { return lastActive; }
  public void setLastActive(LocalDateTime lastActive) { this.lastActive = lastActive; }

  public boolean isProfileLocked() { return profileLocked; }
  public void setProfileLocked(boolean profileLocked) { this.profileLocked = profileLocked; }

  public boolean isOnline() { return isOnline; }
  public void setOnline(boolean online) { isOnline = online; }

  public String getAbout() { return about; }
  public void setAbout(String about) { this.about = about; }

  public String getWorkplace() { return workplace; }
  public void setWorkplace(String workplace) { this.workplace = workplace; }

  public String getCurrentCity() { return currentCity; }
  public void setCurrentCity(String currentCity) { this.currentCity = currentCity; }

  public String getHometown() { return hometown; }
  public void setHometown(String hometown) { this.hometown = hometown; }

  public String getRelationshipStatus() { return relationshipStatus; }
  public void setRelationshipStatus(String relationshipStatus) { this.relationshipStatus = relationshipStatus; }

  public String getEducation() { return education; }
  public void setEducation(String education) { this.education = education; }

  public boolean isShowFriendsPublicly() { return showFriendsPublicly; }
  public void setShowFriendsPublicly(boolean showFriendsPublicly) { this.showFriendsPublicly = showFriendsPublicly; }

  public String getWebsite() { return website; }
  public void setWebsite(String website) { this.website = website; }

  public String getInterests() { return interests; }
  public void setInterests(String interests) { this.interests = interests; }

  public boolean isHasRecentLocationChange() { return hasRecentLocationChange; }
  public void setHasRecentLocationChange(boolean hasRecentLocationChange) { this.hasRecentLocationChange = hasRecentLocationChange; }
}