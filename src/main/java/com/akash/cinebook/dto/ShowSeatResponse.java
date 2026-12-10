package com.akash.cinebook.dto;

import com.akash.cinebook.enums.SeatStatus;
import com.akash.cinebook.enums.SeatType;

public record ShowSeatResponse(
        Long showSeatId,
        String seatNumber,
        SeatType seatType,
        SeatStatus status
) {
}