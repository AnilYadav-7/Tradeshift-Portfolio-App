package com.tradeshift.portfolio.controller;

import com.tradeshift.portfolio.dto.PortfolioSummaryDTO;
import com.tradeshift.portfolio.dto.UpdatePortfolioDTO;
import com.tradeshift.portfolio.model.Holding;
import com.tradeshift.portfolio.model.Portfolio;
import com.tradeshift.portfolio.service.PortfolioService;
import com.tradeshift.portfolio.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@CrossOrigin(origins = {"http://localhost:3000"}, allowCredentials = "true")
@RequestMapping("/portfolios")
@RequiredArgsConstructor
public class PortfolioController {

    private final PortfolioService portfolioService;
    private final JwtUtil jwtUtil;

    @PostMapping("/create")
    public ResponseEntity<Portfolio> createPortfolio(@RequestHeader("Authorization") String jwt,
                                                     @RequestParam String portfolioName,
                                                     @RequestParam String description) {
        try{
            // Validate JWT token
            if (!jwtUtil.validateToken(jwt)) {
                return new ResponseEntity<>(null, HttpStatus.UNAUTHORIZED);
            }
            // Get user email from JWT token
            String userEmail = jwtUtil.getEmailFromToken(jwt);
            if (userEmail == null) {
                return new ResponseEntity<>(null, HttpStatus.UNAUTHORIZED);
            }
            // Use email as userId
            Portfolio portfolio = portfolioService.createPortfolio(userEmail, portfolioName, description);
            return new ResponseEntity<>(portfolio, HttpStatus.CREATED);
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(null, HttpStatus.CONFLICT);
        }
    }

    @PutMapping("/{portfolioId}")
    public ResponseEntity<Portfolio> updatePortfolio(
            @PathVariable String portfolioId,
            @RequestBody UpdatePortfolioDTO request) {
        try {
            Portfolio updatedPortfolio = portfolioService.updatePortfolio(
                    portfolioId,
                    request.getPortfolioName(),
                    request.getDescription(),
                    LocalDateTime.now()
            );
            return ResponseEntity.ok(updatedPortfolio);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/{portfolioId}")
    public ResponseEntity<Portfolio> getPortfolioById(@PathVariable String portfolioId) {
        try {
            Portfolio portfolio = portfolioService.getPortfolioById(portfolioId);
            return new ResponseEntity<>(portfolio, HttpStatus.OK);
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(null, HttpStatus.NOT_FOUND);
        }
    }

    @GetMapping("/user")
    public ResponseEntity<List<Portfolio>> getPortfoliosByUser(@RequestHeader("Authorization") String jwt) {
        try {
            System.out.println("🔍 Received JWT: " + jwt); // DEBUG

            // Validate JWT token
            if (!jwtUtil.validateToken(jwt)) {
                System.out.println("❌ JWT validation failed"); // DEBUG
                return new ResponseEntity<>(null, HttpStatus.UNAUTHORIZED);
            }

            // Get user email from JWT token
            String userEmail = jwtUtil.getEmailFromToken(jwt);
            System.out.println("✅ Extracted email: " + userEmail); // DEBUG

            if (userEmail == null) {
                System.out.println("❌ Email is null"); // DEBUG
                return new ResponseEntity<>(null, HttpStatus.UNAUTHORIZED);
            }

            List<Portfolio> portfolios = portfolioService.getPortfoliosByUser(userEmail);
            System.out.println("✅ Found portfolios: " + portfolios.size()); // DEBUG

            return new ResponseEntity<>(portfolios, HttpStatus.OK);
        } catch (Exception e) {
            System.out.println("❌ Error: " + e.getMessage()); // DEBUG
            e.printStackTrace();
            return new ResponseEntity<>(null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @GetMapping("/{portfolioId}/summary")
    public ResponseEntity<PortfolioSummaryDTO> getPortfolioSummary(@PathVariable String portfolioId) {
        try{
            PortfolioSummaryDTO summary = portfolioService.calculatePortfolioSummary(portfolioId);
            return new ResponseEntity<>(summary, HttpStatus.OK);
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(null, HttpStatus.NOT_FOUND);
        }
    }
    @GetMapping("/{portfolioId}/holdings")
    public ResponseEntity<List<Holding>> getHoldings(@PathVariable String portfolioId) {
        try {
            List<Holding> holdings = portfolioService.getHoldings(portfolioId);
            return new ResponseEntity<>(holdings, HttpStatus.OK);
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(null, HttpStatus.NOT_FOUND);
        }
    }

    @GetMapping("/search")
    public ResponseEntity<Map<String, Object>> searchAll(
            @RequestHeader("Authorization") String jwt,
            @RequestParam String query) {
        try {
            // 🔐 Validate JWT
            if (!jwtUtil.validateToken(jwt)) {
                return new ResponseEntity<>(Map.of("error", "Invalid or expired JWT"), HttpStatus.UNAUTHORIZED);
            }

            // 🧾 Validate query
            if (query == null || query.trim().isEmpty()) {
                return new ResponseEntity<>(Map.of("error", "Query cannot be empty"), HttpStatus.BAD_REQUEST);
            }

            // ✅ Extract userId (NOT email)
            String userId = jwtUtil.getUserIdFromToken(jwt);
            if (userId == null) {
                return new ResponseEntity<>(Map.of("error", "Invalid token or user ID not found"), HttpStatus.UNAUTHORIZED);
            }

            String searchQuery = query.trim().toLowerCase();
            Map<String, Object> response = new HashMap<>();

            // 🔹 Search user's portfolios by name or description
            List<Portfolio> portfolios = portfolioService.getPortfoliosByUser(userId).stream()
                    .filter(p ->
                            (p.getPortfolioName() != null && p.getPortfolioName().toLowerCase().contains(searchQuery)) ||
                                    (p.getDescription() != null && p.getDescription().toLowerCase().contains(searchQuery))
                    )
                    .collect(Collectors.toList());
            response.put("portfolios", portfolios);

            // 🔹 Search holdings within those portfolios
            List<Holding> allHoldings = new ArrayList<>();
            for (Portfolio p : portfolios) {
                List<Holding> holdings = portfolioService.getHoldings(p.getId());
                if (holdings != null) {
                    allHoldings.addAll(
                            holdings.stream()
                                    .filter(h ->
                                            (h.getAssetSymbol() != null && h.getAssetSymbol().toLowerCase().contains(searchQuery)) ||
                                                    (h.getAssetName() != null && h.getAssetName().toLowerCase().contains(searchQuery))
                                    )
                                    .collect(Collectors.toList())
                    );
                }
            }
            response.put("holdings", allHoldings);

            // 🔹 Search summaries (optional)
            List<PortfolioSummaryDTO> summaries = portfolios.stream()
                    .map(p -> portfolioService.calculatePortfolioSummary(p.getId()))
                    .filter(s -> s != null && s.getTotalInvestedValue() > 0)
                    .collect(Collectors.toList());
            response.put("summaries", summaries);

            // ✅ Return consolidated search result
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            e.printStackTrace();
            return new ResponseEntity<>(Map.of("error", "Internal server error"), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }


    @DeleteMapping("/{portfolioId}")
    public ResponseEntity<Void> deletePortfolio(@PathVariable String portfolioId) {
        try {
            portfolioService.deletePortfolio(portfolioId);
            return new ResponseEntity<>(HttpStatus.NO_CONTENT);
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
    }

}
