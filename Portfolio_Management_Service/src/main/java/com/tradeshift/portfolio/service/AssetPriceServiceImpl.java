package com.tradeshift.portfolio.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tradeshift.portfolio.exception.AssetNotFoundException;
import com.tradeshift.portfolio.exception.PortfolioNotFoundException;
import com.tradeshift.portfolio.model.AssetPrice;
import com.tradeshift.portfolio.model.Holding;
import com.tradeshift.portfolio.model.Portfolio;
import com.tradeshift.portfolio.repository.AssetPriceRepository;
import com.tradeshift.portfolio.repository.PortfolioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AssetPriceServiceImpl implements AssetPriceService {

    private final AssetPriceRepository assetPriceRepository;
    private final PortfolioRepository portfolioRepository;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    //  Your Twelve Data API Key
    private static final String API_KEY = "15cc22330ba94af5bd24dc11141b07d4";
    private static final String BASE_URL = "https://api.twelvedata.com/price";

    // DateTimeFormatter for String timestamp
    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    // Helper method to get current timestamp as String
    private String getCurrentTimestamp() {
        return LocalDateTime.now().format(FORMATTER);
    }

    @Override
    public AssetPrice getCurrentPrice(String assetSymbol) {
        try {
            // Fetch real-time price from Twelve Data API
            String url = String.format("%s?symbol=%s&apikey=%s", BASE_URL, assetSymbol, API_KEY);

            System.out.println("Fetching price from Twelve Data API: " + assetSymbol);

            String response = restTemplate.getForObject(url, String.class);
            JsonNode jsonNode = objectMapper.readTree(response);

            // Check for API errors
            if (jsonNode.has("status") && "error".equals(jsonNode.get("status").asText())) {
                String errorMessage = jsonNode.get("message").asText();
                System.err.println("API Error: " + errorMessage);
                throw new IllegalArgumentException("API Error: " + errorMessage);
            }

            // Extract price
            double price = jsonNode.get("price").asDouble();

            System.out.println("Price fetched: " + assetSymbol + " = $" + price);

            // Save or update in database
            Optional<AssetPrice> existingPriceOpt = assetPriceRepository.findByAssetSymbol(assetSymbol);
            AssetPrice assetPrice;

            if (existingPriceOpt.isPresent()) {
                assetPrice = existingPriceOpt.get();
                double previousPrice = assetPrice.getCurrentPrice();

                assetPrice.setPreviousClosePrice(previousPrice);
                assetPrice.setCurrentPrice(price);
                assetPrice.setChangeAmount(price - previousPrice);
                assetPrice.setChangePercentage(previousPrice > 0 ?
                        ((price - previousPrice) / previousPrice) * 100 : 0.0);
                assetPrice.setLastUpdated(getCurrentTimestamp()); //  String timestamp
            } else {
                assetPrice = AssetPrice.builder()
                        .assetSymbol(assetSymbol)
                        .currentPrice(price)
                        .previousClosePrice(price)
                        .changeAmount(0.0)
                        .changePercentage(0.0)
                        .lastUpdated(getCurrentTimestamp()) //  String timestamp
                        .build();
            }

            return assetPriceRepository.save(assetPrice);

        } catch (Exception e) {
            System.err.println("Error fetching price for " + assetSymbol + ": " + e.getMessage());

            // If API fails, try to return cached price from database
            Optional<AssetPrice> cachedPrice = assetPriceRepository.findByAssetSymbol(assetSymbol);
            if (cachedPrice.isPresent()) {
                System.out.println("Returning cached price for: " + assetSymbol);
                return cachedPrice.get();
            }

            throw new AssetNotFoundException("Asset not found and no cached price available: " + assetSymbol);
        }
    }

    @Override
    public List<AssetPrice> getCurrentPrices(List<String> assetSymbols) {
        List<AssetPrice> assetPrices = new ArrayList<>();

        if (assetSymbols == null || assetSymbols.isEmpty()) {
            return assetPrices;
        }

        System.out.println("Fetching prices for " + assetSymbols.size() + " assets");

        for (String symbol : assetSymbols) {
            try {
                //Fetch real-time price from Twelve Data API
                String url = String.format("%s?symbol=%s&apikey=%s", BASE_URL, symbol, API_KEY);
                String response = restTemplate.getForObject(url, String.class);
                JsonNode jsonNode = objectMapper.readTree(response);

                if (jsonNode.has("price")) {
                    double price = jsonNode.get("price").asDouble();

                    // Save or update in database
                    Optional<AssetPrice> existingPriceOpt = assetPriceRepository.findByAssetSymbol(symbol);
                    AssetPrice assetPrice;

                    if (existingPriceOpt.isPresent()) {
                        assetPrice = existingPriceOpt.get();
                        double previousPrice = assetPrice.getCurrentPrice();

                        assetPrice.setPreviousClosePrice(previousPrice);
                        assetPrice.setCurrentPrice(price);
                        assetPrice.setChangeAmount(price - previousPrice);
                        assetPrice.setChangePercentage(previousPrice > 0 ?
                                ((price - previousPrice) / previousPrice) * 100 : 0.0);
                        assetPrice.setLastUpdated(getCurrentTimestamp()); // String timestamp
                    } else {
                        assetPrice = AssetPrice.builder()
                                .assetSymbol(symbol)
                                .currentPrice(price)
                                .previousClosePrice(price)
                                .changeAmount(0.0)
                                .changePercentage(0.0)
                                .lastUpdated(getCurrentTimestamp()) //  String timestamp
                                .build();
                    }

                    assetPrices.add(assetPriceRepository.save(assetPrice));
                    System.out.println(symbol + " = $" + price);

                } else {
                    System.err.println(" No price found for: " + symbol);

                    // Try to get cached price
                    Optional<AssetPrice> cachedPrice = assetPriceRepository.findByAssetSymbol(symbol);
                    cachedPrice.ifPresent(assetPrices::add);
                }

                // Small delay to avoid hitting API rate limits (8 requests/minute for free plan)
                Thread.sleep(8000); // 8 second delay between requests

            } catch (Exception e) {
                System.err.println("Error fetching price for " + symbol + ": " + e.getMessage());

                // Try to get cached price
                Optional<AssetPrice> cachedPrice = assetPriceRepository.findByAssetSymbol(symbol);
                cachedPrice.ifPresent(assetPrices::add);
            }
        }

        return assetPrices;
    }

    @Override
    public AssetPrice updateAssetPrice(String assetSymbol, double newPrice) {
        // Step 1: Validate input parameters
        if (assetSymbol == null || assetSymbol.trim().isEmpty()) {
            throw new IllegalArgumentException("Asset symbol cannot be null or empty");
        }
        if (newPrice <= 0) {
            throw new IllegalArgumentException("Price must be greater than 0");
        }

        // Step 2: Find existing asset price record
        Optional<AssetPrice> existingAssetOpt = assetPriceRepository.findByAssetSymbol(assetSymbol);

        // Step 3: Check if asset exists in database
        if (!existingAssetOpt.isPresent()) {
            throw new AssetNotFoundException("Asset not found with symbol: " + assetSymbol);
        }

        AssetPrice existingAsset = existingAssetOpt.get();

        // Step 4: Store previous price for change calculation
        double previousPrice = existingAsset.getCurrentPrice();

        // Step 5: Update the price fields
        existingAsset.setCurrentPrice(newPrice);
        existingAsset.setPreviousClosePrice(previousPrice);
        existingAsset.setChangeAmount(newPrice - previousPrice);
        existingAsset.setChangePercentage(previousPrice > 0 ?
                ((newPrice - previousPrice) / previousPrice) * 100 : 0.0);
        existingAsset.setLastUpdated(getCurrentTimestamp()); //  String timestamp

        // Step 6: Save updated asset price to database
        return assetPriceRepository.save(existingAsset);
    }

    @Override
    public List<AssetPrice> updateAssetPrices(List<String> assetSymbols, List<Double> newPrices) {
        // Step 1: Validate input parameters
        if (assetSymbols == null || newPrices == null) {
            throw new IllegalArgumentException("Asset symbols and prices cannot be null");
        }
        if (assetSymbols.size() != newPrices.size()) {
            throw new IllegalArgumentException("Asset symbols and prices lists must have same size");
        }
        if (assetSymbols.isEmpty()) {
            return new ArrayList<>();
        }

        // Step 2: Validate all prices are positive
        for (Double price : newPrices) {
            if (price <= 0) {
                throw new IllegalArgumentException("All prices must be greater than 0");
            }
        }

        // Step 3: Get existing assets from database
        List<AssetPrice> existingAssets = assetPriceRepository.findByAssetSymbolIn(assetSymbols);

        // Step 4: Update each asset price
        List<AssetPrice> updatedAssets = new ArrayList<>();
        for (int i = 0; i < assetSymbols.size(); i++) {
            String assetSymbol = assetSymbols.get(i);
            double newPrice = newPrices.get(i);

            // Find existing asset
            AssetPrice existingAsset = existingAssets.stream()
                    .filter(asset -> asset.getAssetSymbol().equals(assetSymbol))
                    .findFirst()
                    .orElse(null);

            if (existingAsset != null) {
                // Store previous price
                double previousPrice = existingAsset.getCurrentPrice();

                // Update price fields
                existingAsset.setCurrentPrice(newPrice);
                existingAsset.setPreviousClosePrice(previousPrice);
                existingAsset.setChangeAmount(newPrice - previousPrice);
                existingAsset.setChangePercentage(previousPrice > 0 ?
                        ((newPrice - previousPrice) / previousPrice) * 100 : 0.0);
                existingAsset.setLastUpdated(getCurrentTimestamp()); //  String timestamp

                updatedAssets.add(existingAsset);
            }
        }

        // Step 5: Save all updated assets
        return assetPriceRepository.saveAll(updatedAssets);
    }

    @Override
    public List<AssetPrice> getAssetsByType(String assetType) {
        // Step 1: Validate input parameter
        if (assetType == null || assetType.trim().isEmpty()) {
            throw new IllegalArgumentException("Asset type cannot be null or empty");
        }

        // Step 2: Get all assets of specified type from database
        List<AssetPrice> assets = assetPriceRepository.findByAssetType(assetType);

        // Step 3: Return the list of assets
        return assets != null ? assets : new ArrayList<>();
    }

    @Override
    public void refreshPortfolioPrices(String portfolioId) {
        System.out.println("🔄 Refreshing prices for portfolio: " + portfolioId);

        // Step 1: Find the portfolio by ID
        Portfolio portfolio = portfolioRepository.findById(portfolioId)
                .orElseThrow(() -> new PortfolioNotFoundException("Portfolio not found with ID: " + portfolioId));

        // Step 2: Get all holdings from the portfolio
        List<Holding> holdings = portfolio.getHoldings();

        // Step 3: Check if portfolio has any holdings
        if (holdings == null || holdings.isEmpty()) {
            System.out.println("⚠️ No holdings found in portfolio");
            return;
        }

        // Step 4: Extract all unique asset symbols from holdings
        List<String> assetSymbols = holdings.stream()
                .map(Holding::getAssetSymbol)
                .distinct()
                .toList();

        System.out.println("📊 Found " + assetSymbols.size() + " unique assets to refresh");

        // Step 5: Fetch latest prices for all assets from Twelve Data API
        for (String symbol : assetSymbols) {
            try {
                // 📡 Fetch real-time price
                String url = String.format("%s?symbol=%s&apikey=%s", BASE_URL, symbol, API_KEY);
                String response = restTemplate.getForObject(url, String.class);
                JsonNode jsonNode = objectMapper.readTree(response);

                if (jsonNode.has("price")) {
                    double newPrice = jsonNode.get("price").asDouble();

                    // Update holding's current price
                    holdings.stream()
                            .filter(h -> h.getAssetSymbol().equals(symbol))
                            .forEach(h -> {
                                h.setCurrentPrice(newPrice);
                                h.setCurrentValue(h.getQuantity() * newPrice);
                                h.setProfitLoss(h.getCurrentValue() - h.getInvestedValue());
                                if (h.getInvestedValue() > 0) {
                                    h.setChangePercentage((h.getProfitLoss() / h.getInvestedValue()) * 100);
                                }
                                h.setLastUpdated(LocalDateTime.now());
                            });

                    // Also update in AssetPrice collection
                    Optional<AssetPrice> existingPriceOpt = assetPriceRepository.findByAssetSymbol(symbol);
                    AssetPrice assetPrice;

                    if (existingPriceOpt.isPresent()) {
                        assetPrice = existingPriceOpt.get();
                        double previousPrice = assetPrice.getCurrentPrice();

                        assetPrice.setPreviousClosePrice(previousPrice);
                        assetPrice.setCurrentPrice(newPrice);
                        assetPrice.setChangeAmount(newPrice - previousPrice);
                        assetPrice.setChangePercentage(previousPrice > 0 ?
                                ((newPrice - previousPrice) / previousPrice) * 100 : 0.0);
                        assetPrice.setLastUpdated(getCurrentTimestamp()); //  String timestamp
                    } else {
                        assetPrice = AssetPrice.builder()
                                .assetSymbol(symbol)
                                .currentPrice(newPrice)
                                .previousClosePrice(newPrice)
                                .changeAmount(0.0)
                                .changePercentage(0.0)
                                .lastUpdated(getCurrentTimestamp()) //  String timestamp
                                .build();
                    }
                    assetPriceRepository.save(assetPrice);

                    System.out.println("Updated: " + symbol + " = $" + newPrice);
                }

                // ⏱️ Delay to avoid rate limit
                Thread.sleep(8000);

            } catch (Exception e) {
                System.err.println("Error refreshing price for " + symbol + ": " + e.getMessage());
            }
        }

        // Step 6: Save updated portfolio with refreshed holdings
        portfolio.setHoldings(holdings);
        portfolio.setUpdatedAt(LocalDateTime.now());
        portfolioRepository.save(portfolio);

        System.out.println("Portfolio prices refresh completed");
    }
}
