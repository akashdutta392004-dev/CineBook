package com.akash.cinebook.dto;

import com.akash.cinebook.enums.BookingStatus;

public record CancelBookingResponse(
        Long bookingId,
        BookingStatus status,
        String message
) {}