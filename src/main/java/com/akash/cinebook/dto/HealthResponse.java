package com.akash.cinebook.dto;

public record HealthResponse(
        String status,
        String application,
        String message
) {
}