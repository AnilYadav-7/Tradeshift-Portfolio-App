package com.tradeshift.portfolio.response;

import com.tradeshift.portfolio.domain.Role;
import com.tradeshift.portfolio.domain.UserStatus;
import lombok.Builder;
import lombok.Value;

import java.time.Instant;

@Value
@Builder
public class AdminUserResponse {
    Long id;
    String fullName;
    String email;
    String mobile;
    Role role;
    UserStatus status;
    boolean twoFactorEnabled;
    Instant createdAt;
    Instant updatedAt;
}

