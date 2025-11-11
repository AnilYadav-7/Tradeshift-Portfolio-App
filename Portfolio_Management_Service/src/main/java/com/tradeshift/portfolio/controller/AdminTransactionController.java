package com.tradeshift.portfolio.controller;

import com.tradeshift.portfolio.model.Transaction;
import com.tradeshift.portfolio.security.JwtUtil;
import com.tradeshift.portfolio.service.TransactionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
@RequestMapping("/admin/transactions")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminTransactionController {

    private final TransactionService transactionService;
    private final JwtUtil jwtUtil;

    @GetMapping
    public ResponseEntity<List<Transaction>> getAllTransactions(
            @RequestHeader("Authorization") String jwt,
            @RequestParam(required = false) String userEmail) {
        try {
            // Validate JWT token
            if (!jwtUtil.validateToken(jwt)) {
                return new ResponseEntity<>(null, HttpStatus.UNAUTHORIZED);
            }

            // Check if user has admin role
            if (!jwtUtil.hasRole(jwt, "ADMIN")) {
                return new ResponseEntity<>(null, HttpStatus.FORBIDDEN);
            }

            List<Transaction> transactions;

            // If userEmail filter is provided, get transactions for that user
            if (userEmail != null && !userEmail.trim().isEmpty()) {
                log.info("Admin fetching transactions for user: {}", userEmail);
                transactions = transactionService.getTransactionsByUser(userEmail.trim());
            } else {
                // If no filter, return empty list (or implement getAllTransactions if needed)
                log.warn("Admin transactions endpoint called without userEmail filter");
                return new ResponseEntity<>(List.of(), HttpStatus.OK);
            }

            return new ResponseEntity<>(transactions, HttpStatus.OK);
        } catch (Exception e) {
            log.error("Error fetching admin transactions: {}", e.getMessage(), e);
            return new ResponseEntity<>(null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @GetMapping("/{transactionId}")
    public ResponseEntity<Transaction> getTransactionById(
            @RequestHeader("Authorization") String jwt,
            @PathVariable String transactionId) {
        try {
            // Validate JWT token
            if (!jwtUtil.validateToken(jwt)) {
                return new ResponseEntity<>(null, HttpStatus.UNAUTHORIZED);
            }

            // Check if user has admin role
            if (!jwtUtil.hasRole(jwt, "ADMIN")) {
                return new ResponseEntity<>(null, HttpStatus.FORBIDDEN);
            }

            // Note: You may need to add getTransactionById method to TransactionService
            // For now, returning 404 as this endpoint may not be needed
            return new ResponseEntity<>(null, HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error fetching transaction by ID: {}", e.getMessage(), e);
            return new ResponseEntity<>(null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}

