package com.tradeshift.portfolio.controller;

import com.tradeshift.portfolio.model.Portfolio;
import com.tradeshift.portfolio.security.JwtUtil;
import com.tradeshift.portfolio.service.PortfolioService;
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
@RequestMapping("/admin/portfolios")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminPortfolioController {

    private final PortfolioService portfolioService;
    private final JwtUtil jwtUtil;

    @GetMapping
    public ResponseEntity<List<Portfolio>> getAllPortfolios(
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

            List<Portfolio> portfolios;

            // If userEmail filter is provided, get portfolios for that user
            if (userEmail != null && !userEmail.trim().isEmpty()) {
                log.info("Admin fetching portfolios for user: {}", userEmail);
                portfolios = portfolioService.getPortfoliosByUser(userEmail.trim());
            } else {
                // If no filter, return empty list (or implement getAllPortfolios if needed)
                log.warn("Admin portfolios endpoint called without userEmail filter");
                return new ResponseEntity<>(List.of(), HttpStatus.OK);
            }

            return new ResponseEntity<>(portfolios, HttpStatus.OK);
        } catch (Exception e) {
            log.error("Error fetching admin portfolios: {}", e.getMessage(), e);
            return new ResponseEntity<>(null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @GetMapping("/{portfolioId}")
    public ResponseEntity<Portfolio> getPortfolioById(
            @RequestHeader("Authorization") String jwt,
            @PathVariable String portfolioId) {
        try {
            // Validate JWT token
            if (!jwtUtil.validateToken(jwt)) {
                return new ResponseEntity<>(null, HttpStatus.UNAUTHORIZED);
            }

            // Check if user has admin role
            if (!jwtUtil.hasRole(jwt, "ADMIN")) {
                return new ResponseEntity<>(null, HttpStatus.FORBIDDEN);
            }

            Portfolio portfolio = portfolioService.getPortfolioById(portfolioId);
            return new ResponseEntity<>(portfolio, HttpStatus.OK);
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(null, HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            log.error("Error fetching portfolio by ID: {}", e.getMessage(), e);
            return new ResponseEntity<>(null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}

