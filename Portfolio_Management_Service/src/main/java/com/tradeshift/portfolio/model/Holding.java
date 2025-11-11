package com.tradeshift.portfolio.model;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import java.time.Instant;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "holdings")
public class Holding {

    @Id
    private String id;

    @Field("portfolio_id")
    private String portfolioId;

    @Field("asset_symbol")
    private String assetSymbol;

    @Field("asset_name")
    private String assetName;

    @Field("asset_type")
    private String assetType;

    @Field("quantity")
    private Double quantity;

    @Field("avg_buy_price")
    private Double avgBuyPrice;

    @Field("current_price")
    private Double currentPrice;

    @Field("current_value")
    private Double currentValue;

    @Field("invested_value")
    private Double investedValue;

    @Field("profit_loss")
    private Double profitLoss;

    @Field("change_percentage")
    private Double changePercentage;

    @CreatedDate
    @Field("created_at")
    private Instant createdAt;

    @Field("last_updated")
    private LocalDateTime lastUpdated;
}
