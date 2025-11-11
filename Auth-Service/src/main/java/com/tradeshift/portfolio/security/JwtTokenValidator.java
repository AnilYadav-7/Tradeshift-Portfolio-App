package com.tradeshift.portfolio.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.crypto.SecretKey;
import java.io.IOException;
import java.util.List;

@Component // 👈 Add this so Spring manages this bean
public class JwtTokenValidator extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {
        // getting autherization header and storing it in jwt
        String jwt = request.getHeader(JwtConstant.JWT_Header);

        //remove bearer from prefix of jwt token
        if (jwt != null && jwt.startsWith("Bearer ")) {
            jwt = jwt.substring(7);
            //
            try {
                //store secret key in key
                SecretKey key = Keys.hmacShaKeyFor(JwtConstant.SECRET_KEY.getBytes());
                // decode signing key with secret key and claim user email and authorities and store in list
                Claims claims = Jwts.parserBuilder()
                        .setSigningKey(key)
                        .build()
                        .parseClaimsJws(jwt)
                        .getBody();

                String email = String.valueOf(claims.get("email"));
                String authorities = String.valueOf(claims.get("authorities"));

                List<GrantedAuthority> authoritiesList =
                        AuthorityUtils.commaSeparatedStringToAuthorityList(authorities);
                //store user details by creating object of authentication  for future security verification
                Authentication authentication = new UsernamePasswordAuthenticationToken(
                        email,
                        null,
                        authoritiesList
                );

                // Set authentication context
                SecurityContextHolder.getContext().setAuthentication(authentication);

                System.out.println("✅ JWT validated for user: " + email);

            } catch (Exception e) {
                System.out.println("❌ Invalid JWT: " + e.getMessage());
            }
        } else {
            System.out.println("⚠️ No JWT found in header");
        }

        filterChain.doFilter(request, response);
    }
}

