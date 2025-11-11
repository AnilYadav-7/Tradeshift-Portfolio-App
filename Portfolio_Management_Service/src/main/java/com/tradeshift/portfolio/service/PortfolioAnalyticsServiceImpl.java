package com.tradeshift.portfolio.service;

import com.tradeshift.portfolio.dto.PortfolioAnalyticsDTO;
import com.tradeshift.portfolio.exception.PortfolioNotFoundException;
import com.tradeshift.portfolio.model.Holding;
import com.tradeshift.portfolio.model.Portfolio;
import com.tradeshift.portfolio.model.Transaction;
import com.tradeshift.portfolio.repository.PortfolioRepository;
import com.tradeshift.portfolio.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PortfolioAnalyticsServiceImpl implements PortfolioAnalyticsService {

    private final PortfolioRepository portfolioRepository;
    private final TransactionRepository transactionRepository;

    @Override
    public PortfolioAnalyticsDTO getPortfolioAnalytics(String portfolioId) {
        // Fetch portfolio
        Portfolio portfolio = portfolioRepository.findById(portfolioId)
                .orElseThrow(() -> new PortfolioNotFoundException("Portfolio not found: " + portfolioId));

        // Fetch all transactions for this portfolio
        List<Transaction> transactions = transactionRepository.findByPortfolioId(portfolioId);

        // Calculate current metrics
        double currentValue = calculateCurrentValue(portfolio.getHoldings());
        double totalInvested = calculateTotalInvested(portfolio.getHoldings());
        double totalProfitLoss = currentValue - totalInvested;
        double profitLossPercentage = totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0;

        return PortfolioAnalyticsDTO.builder()
                .portfolioId(portfolio.getId())
                .portfolioName(portfolio.getPortfolioName())
                .currentValue(currentValue)
                .totalInvested(totalInvested)
                .totalProfitLoss(totalProfitLoss)
                .profitLossPercentage(profitLossPercentage)
                .dailyData(generateDailyData(transactions, portfolio))
                .weeklyData(generateWeeklyData(transactions, portfolio))
                .monthlyData(generateMonthlyData(transactions, portfolio))
                .yearlyData(generateYearlyData(transactions, portfolio))
                .assetAllocations(generateAssetAllocations(portfolio.getHoldings()))
                .performanceMetrics(calculatePerformanceMetrics(transactions, portfolio))
                .build();
    }

    private double calculateCurrentValue(List<Holding> holdings) {
        return holdings.stream()
                .mapToDouble(h -> h.getCurrentValue() != null ? h.getCurrentValue() : 0)
                .sum();
    }

    private double calculateTotalInvested(List<Holding> holdings) {
        return holdings.stream()
                .mapToDouble(h -> h.getInvestedValue() != null ? h.getInvestedValue() : 0)
                .sum();
    }

    // Generate daily data (last 30 days)
    private List<PortfolioAnalyticsDTO.TimeSeriesData> generateDailyData(
            List<Transaction> transactions, Portfolio portfolio) {

        List<PortfolioAnalyticsDTO.TimeSeriesData> dailyData = new ArrayList<>();
        LocalDate today = LocalDate.now();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");

        for (int i = 29; i >= 0; i--) {
            LocalDate date = today.minusDays(i);
            double value = calculatePortfolioValueAtDate(transactions, portfolio, date);
            double invested = calculateInvestedAtDate(transactions, date);
            double pl = value - invested;
            double plPercent = invested > 0 ? (pl / invested) * 100 : 0;

            dailyData.add(PortfolioAnalyticsDTO.TimeSeriesData.builder()
                    .date(date.format(formatter))
                    .portfolioValue(value)
                    .profitLoss(pl)
                    .profitLossPercentage(plPercent)
                    .build());
        }

        return dailyData;
    }

    // Generate weekly data (last 12 weeks)
    private List<PortfolioAnalyticsDTO.TimeSeriesData> generateWeeklyData(
            List<Transaction> transactions, Portfolio portfolio) {

        List<PortfolioAnalyticsDTO.TimeSeriesData> weeklyData = new ArrayList<>();
        LocalDate today = LocalDate.now();

        for (int i = 11; i >= 0; i--) {
            LocalDate weekEnd = today.minusWeeks(i);
            double value = calculatePortfolioValueAtDate(transactions, portfolio, weekEnd);
            double invested = calculateInvestedAtDate(transactions, weekEnd);
            double pl = value - invested;
            double plPercent = invested > 0 ? (pl / invested) * 100 : 0;

            weeklyData.add(PortfolioAnalyticsDTO.TimeSeriesData.builder()
                    .date("Week of " + weekEnd.toString())
                    .portfolioValue(value)
                    .profitLoss(pl)
                    .profitLossPercentage(plPercent)
                    .build());
        }

        return weeklyData;
    }

    // Generate monthly data (last 12 months)
    private List<PortfolioAnalyticsDTO.TimeSeriesData> generateMonthlyData(
            List<Transaction> transactions, Portfolio portfolio) {

        List<PortfolioAnalyticsDTO.TimeSeriesData> monthlyData = new ArrayList<>();
        LocalDate today = LocalDate.now();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM");

        for (int i = 11; i >= 0; i--) {
            LocalDate monthEnd = today.minusMonths(i);
            double value = calculatePortfolioValueAtDate(transactions, portfolio, monthEnd);
            double invested = calculateInvestedAtDate(transactions, monthEnd);
            double pl = value - invested;
            double plPercent = invested > 0 ? (pl / invested) * 100 : 0;

            monthlyData.add(PortfolioAnalyticsDTO.TimeSeriesData.builder()
                    .date(monthEnd.format(formatter))
                    .portfolioValue(value)
                    .profitLoss(pl)
                    .profitLossPercentage(plPercent)
                    .build());
        }

        return monthlyData;
    }

    // Generate yearly data (last 5 years)
    private List<PortfolioAnalyticsDTO.TimeSeriesData> generateYearlyData(
            List<Transaction> transactions, Portfolio portfolio) {

        List<PortfolioAnalyticsDTO.TimeSeriesData> yearlyData = new ArrayList<>();
        LocalDate today = LocalDate.now();

        for (int i = 4; i >= 0; i--) {
            LocalDate yearEnd = today.minusYears(i);
            double value = calculatePortfolioValueAtDate(transactions, portfolio, yearEnd);
            double invested = calculateInvestedAtDate(transactions, yearEnd);
            double pl = value - invested;
            double plPercent = invested > 0 ? (pl / invested) * 100 : 0;

            yearlyData.add(PortfolioAnalyticsDTO.TimeSeriesData.builder()
                    .date(String.valueOf(yearEnd.getYear()))
                    .portfolioValue(value)
                    .profitLoss(pl)
                    .profitLossPercentage(plPercent)
                    .build());
        }

        return yearlyData;
    }

    // Calculate portfolio value at specific date
    private double calculatePortfolioValueAtDate(
            List<Transaction> transactions, Portfolio portfolio, LocalDate date) {

        // Filter transactions up to this date
        List<Transaction> relevantTxns = transactions.stream()
                .filter(t -> {
                    LocalDate txnDate = t.getTransactionDate().toLocalDate();
                    return !txnDate.isAfter(date);
                })
                .collect(Collectors.toList());

        // Calculate value based on current prices (simplified)
        return portfolio.getHoldings().stream()
                .mapToDouble(h -> h.getCurrentValue() != null ? h.getCurrentValue() : 0)
                .sum();
    }

    // Calculate total invested at specific date
    private double calculateInvestedAtDate(List<Transaction> transactions, LocalDate date) {
        return transactions.stream()
                .filter(t -> {
                    LocalDate txnDate = t.getTransactionDate().toLocalDate();
                    return !txnDate.isAfter(date);
                })
                .filter(t -> "BUY".equals(t.getTransactionType()))
                .mapToDouble(Transaction::getTotalValue)
                .sum();
    }

    // Generate asset allocations
    private List<PortfolioAnalyticsDTO.AssetAllocation> generateAssetAllocations(List<Holding> holdings) {
        double totalValue = calculateCurrentValue(holdings);

        return holdings.stream()
                .map(h -> {
                    double value = h.getCurrentValue() != null ? h.getCurrentValue() : 0;
                    double percentage = totalValue > 0 ? (value / totalValue) * 100 : 0;

                    return PortfolioAnalyticsDTO.AssetAllocation.builder()
                            .assetSymbol(h.getAssetSymbol())
                            .assetName(h.getAssetName())
                            .value(value)
                            .percentage(percentage)
                            .build();
                })
                .collect(Collectors.toList());
    }

    // Calculate performance metrics
    private PortfolioAnalyticsDTO.PerformanceMetrics calculatePerformanceMetrics(
            List<Transaction> transactions, Portfolio portfolio) {

        return PortfolioAnalyticsDTO.PerformanceMetrics.builder()
                .bestDay(0.0)  // Calculate from daily changes
                .worstDay(0.0)
                .averageReturn(0.0)
                .volatility(0.0)
                .totalTransactions(transactions.size())
                .build();
    }
}
