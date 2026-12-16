package com.akash.cinebook.dto;

import com.akash.cinebook.enums.BookingStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record BookingResponse(
        Long bookingId,
        Long showId,

        // Movie details
        String movieTitle,
        String posterUrl,
        String language,
        Integer durationMinutes,

        // Show details
        LocalDateTime showStartTime,
        LocalDateTime showEndTime,

        // Theatre details
        String theatreName,
        String theatreCity,
        String theatreAddress,
        String screenName,

        // Booking details
        List<String> seatNumbers,
        BigDecimal totalAmount,
        BookingStatus status,
        LocalDateTime bookingTime
) {}