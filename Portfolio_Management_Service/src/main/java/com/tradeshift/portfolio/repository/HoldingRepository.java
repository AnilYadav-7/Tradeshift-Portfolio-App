package com.tradeshift.portfolio.repository;

import com.tradeshift.portfolio.model.Holding;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Collection;
import java.util.List;

public interface HoldingRepository extends MongoRepository<Holding, String> {

    List<Holding> findByPortfolioId(String portfolioId);

    void deleteByPortfolioId(String portfolioId);

    void deleteByPortfolioIdIn(Collection<String> portfolioIds);
}
