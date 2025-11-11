package com.tradeshift.portfolio.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;

@Component
public class JwtUtil {

    private static final String SECRET_KEY = JwtConstant.SECRET_KEY;
    private static final SecretKey SIGNING_KEY = Keys.hmacShaKeyFor(SECRET_KEY.getBytes());

    private Claims parseClaims(String token) {
        String bare = token != null && token.startsWith("Bearer ") ? token.substring(7) : token;
        return Jwts.parserBuilder()
                .setSigningKey(SIGNING_KEY)
                .build()
                .parseClaimsJws(bare)
                .getBody();
    }

    public String getUserIdFromToken(String token) {
        try {
            return parseClaims(token).get("userId", String.class);
        } catch (Exception e) {
            return null;
        }
    }
    
    public String getEmailFromToken(String token) {
        try {
            return parseClaims(token).get("email", String.class);
        } catch (Exception e) {
            return null;
        }
    }
    public String getAuthoritiesFromToken(String token) {
        try {
            return parseClaims(token).get("authorities", String.class);
        } catch (Exception e) {
            return null;
        }
    }

    public boolean hasRole(String token, String role) {
        String authorities = getAuthoritiesFromToken(token);
        return authorities != null && authorities.contains("ROLE_" + role.toUpperCase());
    }

    public boolean isTokenExpired(String token) {
        try {
            Date exp = parseClaims(token).getExpiration();
            return exp != null && exp.before(new Date());
        } catch (Exception e) {
            return true;
        }
    }

    public boolean validateToken(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
