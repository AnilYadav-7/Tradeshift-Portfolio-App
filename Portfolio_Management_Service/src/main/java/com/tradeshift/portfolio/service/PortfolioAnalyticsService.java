package com.tradeshift.portfolio.service;

import com.tradeshift.portfolio.dto.PortfolioAnalyticsDTO;

public interface PortfolioAnalyticsService {

    // Get comprehensive portfolio analytics
    PortfolioAnalyticsDTO getPortfolioAnalytics(String portfolioId);

}
