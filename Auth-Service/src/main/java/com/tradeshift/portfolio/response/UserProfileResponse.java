package com.tradeshift.portfolio.response;

import lombok.Data;

@Data
public class UserProfileResponse {
    private Long id;
    private String fullName;
    private String email;
    private String mobile;
    private String role;
    private boolean twoFactorEnabled;
}
