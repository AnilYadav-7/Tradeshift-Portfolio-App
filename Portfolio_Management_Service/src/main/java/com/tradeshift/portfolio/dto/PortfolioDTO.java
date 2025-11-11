package com.tradeshift.portfolio.dto;


import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PortfolioDTO {
    private String userId;
    private String portfolioName;
    private String description;

    @Field("created_at")
    @CreatedDate
    private Instant createdAt;

    @Field("last_updated")
    private LocalDateTime lastUpdated;
    private List<HoldingDTO> holdings;

}
