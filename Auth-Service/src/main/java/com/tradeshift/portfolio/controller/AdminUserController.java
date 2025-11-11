package com.tradeshift.portfolio.controller;

import com.tradeshift.portfolio.domain.Role;
import com.tradeshift.portfolio.domain.UserStatus;
import com.tradeshift.portfolio.model.User;
import com.tradeshift.portfolio.response.AdminUserResponse;
import com.tradeshift.portfolio.service.PortfolioServiceClient;
import com.tradeshift.portfolio.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/auth/admin/users")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {

    private final UserService userService;
    private final PortfolioServiceClient portfolioServiceClient;

    @GetMapping
    public ResponseEntity<Map<String, Object>> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status) {

        Role roleFilter = parseRole(role);
        UserStatus statusFilter = parseStatus(status);

        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.max(size, 1), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> results = userService.searchUsers(search, roleFilter, statusFilter, pageable);

        List<AdminUserResponse> content = results.getContent().stream()
                .map(this::toResponse)
                .toList();

        Map<String, Object> response = new HashMap<>();
        response.put("content", content);
        response.put("page", results.getNumber());
        response.put("size", results.getSize());
        response.put("totalElements", results.getTotalElements());
        response.put("totalPages", results.getTotalPages());

        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/activate")
    public ResponseEntity<AdminUserResponse> activateUser(@PathVariable Long id) {
        User updated = userService.updateUserStatus(id, UserStatus.ACTIVE);
        return ResponseEntity.ok(toResponse(updated));
    }

    @PostMapping("/{id}/deactivate")
    public ResponseEntity<AdminUserResponse> deactivateUser(@PathVariable Long id) {
        User updated = userService.updateUserStatus(id, UserStatus.INACTIVE);
        return ResponseEntity.ok(toResponse(updated));
    }

    @PostMapping("/{id}/promote")
    public ResponseEntity<AdminUserResponse> promoteUser(@PathVariable Long id) {
        User updated = userService.updateUserRole(id, Role.ADMIN);
        return ResponseEntity.ok(toResponse(updated));
    }

    @PostMapping("/{id}/demote")
    public ResponseEntity<AdminUserResponse> demoteUser(@PathVariable Long id) {
        User updated = userService.updateUserRole(id, Role.USER);
        return ResponseEntity.ok(toResponse(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id,
                                           @RequestHeader("Authorization") String jwt) {

        User user = userService.getUserById(id);

        try {
            portfolioServiceClient.purgeUserData(jwt, user.getEmail());
        } catch (IllegalStateException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to purge user portfolio data", ex);
        }

        userService.deleteUser(id);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    private AdminUserResponse toResponse(User user) {
        return AdminUserResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .mobile(user.getMobile())
                .role(user.getRole())
                .status(user.getStatus())
                .twoFactorEnabled(user.getTwoFactorAuth() != null && user.getTwoFactorAuth().isEnabled())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }

    private Role parseRole(String raw) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }
        try {
            return Role.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private UserStatus parseStatus(String raw) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }
        try {
            return UserStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }
}

