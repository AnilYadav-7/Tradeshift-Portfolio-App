package com.tradeshift.portfolio.controller;

import com.tradeshift.portfolio.model.Holding;
import com.tradeshift.portfolio.service.HoldingService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:5173"}, allowCredentials = "true")
@RequestMapping("/holdings")
@RequiredArgsConstructor
public class HoldingController {

    private final HoldingService holdingService;

    @PostMapping("/{portfolioId}")
    public ResponseEntity<Holding> addHolding(
            @PathVariable String portfolioId,
            @RequestBody Holding holding){
        holding.setPortfolioId(portfolioId);
        holding.setInvestedValue(holding.getQuantity() * holding.getAvgBuyPrice());
        holding.setCurrentValue(holding.getInvestedValue());
        holding.setProfitLoss(0.0);
        holding.setChangePercentage(0.0);
        holding.setCreatedAt(Instant.now());
        holding.setLastUpdated(LocalDateTime.now());
        Holding created = holdingService.addHolding(portfolioId, holding);
        return ResponseEntity.ok(created);
    }

    @PutMapping("/{portfolioId}/{assetSymbol}")
    public ResponseEntity<Holding> updateHolding(
            @PathVariable String portfolioId,
            @PathVariable String assetSymbol,
            @RequestBody Holding updatedHolding) {
        Holding updated = holdingService.updateHolding(portfolioId, assetSymbol, updatedHolding);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{portfolioId}/{assetSymbol}")
    public ResponseEntity<Void> removeHolding(
            @PathVariable String portfolioId,
            @PathVariable String assetSymbol) {
        holdingService.removeHolding(portfolioId, assetSymbol);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{portfolioId}")
    public ResponseEntity<List<Holding>> getHoldingsByPortfolio(
            @PathVariable String portfolioId) {
        List<Holding> holdings = holdingService.getHoldingsByPortfolio(portfolioId);
        return ResponseEntity.ok(holdings);
    }

    @GetMapping("/{portfolioId}/{assetSymbol}")
    public ResponseEntity<Holding> getHoldingByAsset(
            @PathVariable String portfolioId,
            @PathVariable String assetSymbol) {
        Holding holding = holdingService.getHoldingByAsset(portfolioId, assetSymbol);
        return ResponseEntity.ok(holding);
    }

    @PatchMapping("/{portfolioId}/{assetSymbol}/price")
    public ResponseEntity<Void> updateHoldingPrice(
            @PathVariable String portfolioId,
            @PathVariable String assetSymbol,
            @RequestParam double currentPrice) {
        holdingService.updateHoldingPrices(portfolioId, assetSymbol, currentPrice);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/search/{portfolioId}")
    public ResponseEntity<List<Holding>> searchHoldings(
            @PathVariable String portfolioId,
            @RequestParam(required = false) String searchQuery,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant endDate,
            @RequestParam(required = false) String profitStatus) {

        List<Holding> results = holdingService.searchHoldings(
                portfolioId,
                searchQuery,
                startDate,
                endDate,
                profitStatus
        );

        return ResponseEntity.ok(results);
    }
}
