package com.akash.cinebook.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ShowRequest(

        @NotNull(message = "Movie ID is required")
        Long movieId,

        @NotNull(message = "Screen ID is required")
        Long screenId,

        @NotNull(message = "Show start time is required")
        LocalDateTime startTime,

        @NotNull(message = "Show end time is required")
        LocalDateTime endTime,

        @NotNull(message = "Ticket price is required")
        @DecimalMin(value = "0.01", message = "Ticket price must be greater than zero")
        BigDecimal ticketPrice

) {}