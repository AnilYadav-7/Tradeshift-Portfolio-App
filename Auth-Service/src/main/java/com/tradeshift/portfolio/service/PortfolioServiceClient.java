package com.tradeshift.portfolio.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Slf4j
@Service
@RequiredArgsConstructor
public class PortfolioServiceClient {

    private final RestTemplate restTemplate;

    @Value("${portfolio.service.url:http://localhost:8082}")
    private String portfolioServiceUrl;

    public void purgeUserData(String jwt, String userId) {
        String encodedUserId = URLEncoder.encode(userId, StandardCharsets.UTF_8);
        String url = portfolioServiceUrl + "/admin/users/" + encodedUserId + "/purge";

        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.AUTHORIZATION, jwt);

        try {
            ResponseEntity<Void> response = restTemplate.exchange(
                    url,
                    HttpMethod.DELETE,
                    new HttpEntity<>(headers),
                    Void.class
            );

            if (!response.getStatusCode().is2xxSuccessful()) {
                throw new IllegalStateException("Failed to purge portfolio data. Status: " + response.getStatusCode());
            }
        } catch (Exception ex) {
            log.error("Error purging portfolio data for user {}: {}", userId, ex.getMessage());
            throw new IllegalStateException("Unable to purge portfolio data", ex);
        }
    }
}

