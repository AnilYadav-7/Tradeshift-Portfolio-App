package com.tradeshift.portfolio.controller;

import com.tradeshift.portfolio.service.UserDataPurgeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/users")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserDataController {

    private final UserDataPurgeService userDataPurgeService;

    @DeleteMapping("/{userId}/purge")
    public ResponseEntity<Void> purgeUserData(@PathVariable String userId) {
        userDataPurgeService.deleteUserData(userId);
        return ResponseEntity.noContent().build();
    }
}

