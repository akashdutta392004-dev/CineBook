
package com.akash.cinebook.dto;

import com.akash.cinebook.enums.BookingStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record AdminBookingResponse(
        Long bookingId,

        String customerName,
        String customerEmail,

        Long showId,

        String movieTitle,
        String posterUrl,
        String language,
        Integer durationMinutes,

        LocalDateTime showStartTime,
        LocalDateTime showEndTime,

        String theatreName,
        String theatreCity,
        String theatreAddress,
        String screenName,

        List<String> seatNumbers,
        BigDecimal totalAmount,
        BookingStatus status,
        LocalDateTime bookingTime
) {}
