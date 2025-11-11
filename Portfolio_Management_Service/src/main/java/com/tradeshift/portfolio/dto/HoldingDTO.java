package com.tradeshift.portfolio.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HoldingDTO {

    private String assetSymbol;
    private String assetName;
    private String assetType;
    private double quantity;

    @JsonProperty("purchasePrice")
    private double avgBuyPrice;

    private double currentPrice;
    private double currentValue;
    private double investedValue;
    private double profitLoss;
    private double changePercentage;

    private Instant createdAt;
}
