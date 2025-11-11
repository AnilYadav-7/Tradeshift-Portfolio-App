package com.tradeshift.portfolio.service;

import com.tradeshift.portfolio.model.Portfolio;
import com.tradeshift.portfolio.repository.HoldingRepository;
import com.tradeshift.portfolio.repository.PortfolioRepository;
import com.tradeshift.portfolio.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserDataPurgeServiceImpl implements UserDataPurgeService {

    private final PortfolioRepository portfolioRepository;
    private final HoldingRepository holdingRepository;
    private final TransactionRepository transactionRepository;

    @Override
    public void deleteUserData(String userId) {
        log.info("Purging portfolio data for userId={} ", userId);

        List<Portfolio> portfolios = portfolioRepository.findByUserId(userId);
        List<String> portfolioIds = portfolios.stream()
                .map(Portfolio::getId)
                .toList();

        if (!portfolioIds.isEmpty()) {
            log.debug("Deleting holdings for portfolios {}", portfolioIds);
            holdingRepository.deleteByPortfolioIdIn(portfolioIds);

            log.debug("Deleting transactions for portfolios {}", portfolioIds);
            transactionRepository.deleteByPortfolioIdIn(portfolioIds);

            log.debug("Deleting portfolios for userId={}", userId);
            portfolioRepository.deleteByUserId(userId);
        }

        log.debug("Deleting orphan transactions for userId={}", userId);
        transactionRepository.deleteByUserId(userId);
    }
}

