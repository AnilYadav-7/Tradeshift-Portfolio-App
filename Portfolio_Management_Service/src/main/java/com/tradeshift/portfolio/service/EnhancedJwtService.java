package com.tradeshift.portfolio.service;

import com.tradeshift.portfolio.dto.UserProfileDTO;
import com.tradeshift.portfolio.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EnhancedJwtService {

    private final JwtUtil jwtUtil;
    private final AuthServiceClient authServiceClient;

    public boolean validateToken(String token) {
        // First validate locally (faster)
        if (!jwtUtil.validateToken(token)) {
            return false;
        }

        return true; // Local validation passed
    }
    public String getEmailFromToken(String token) {
        if (!validateToken(token)) {
            return null;
        }
        return jwtUtil.getEmailFromToken(token);
    }

    public String getAuthoritiesFromToken(String token) {
        if (!validateToken(token)) {
            return null;
        }
        return jwtUtil.getAuthoritiesFromToken(token);
    }

    public boolean hasRole(String token, String role) {
        if (!validateToken(token)) {
            return false;
        }
        return jwtUtil.hasRole(token, role);
    }

    public UserProfileDTO getUserProfile(String token) {
        if (!validateToken(token)) {
            return null;
        }
        return authServiceClient.getUserProfile(token);
    }
}
