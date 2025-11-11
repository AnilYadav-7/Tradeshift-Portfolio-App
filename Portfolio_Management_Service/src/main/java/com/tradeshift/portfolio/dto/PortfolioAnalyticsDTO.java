package com.tradeshift.portfolio.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PortfolioAnalyticsDTO {

    // Portfolio basic info
    private String portfolioId;
    private String portfolioName;
    private double currentValue;
    private double totalInvested;
    private double totalProfitLoss;
    private double profitLossPercentage;

    // Time-series data for charts
    private List<TimeSeriesData> dailyData;      // Last 30 days
    private List<TimeSeriesData> weeklyData;     // Last 12 weeks
    private List<TimeSeriesData> monthlyData;    // Last 12 months
    private List<TimeSeriesData> yearlyData;     // Last 5 years

    // Asset allocation
    private List<AssetAllocation> assetAllocations;

    // Performance metrics
    private PerformanceMetrics performanceMetrics;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TimeSeriesData {
        private String date;          // "2025-11-04" or "2025-W44" or "2025-11"
        private double portfolioValue;
        private double profitLoss;
        private double profitLossPercentage;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AssetAllocation {
        private String assetSymbol;
        private String assetName;
        private double value;
        private double percentage;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PerformanceMetrics {
        private double bestDay;
        private double worstDay;
        private double averageReturn;
        private double volatility;
        private int totalTransactions;
    }
}
