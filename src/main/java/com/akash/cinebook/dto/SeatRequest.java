
package com.akash.cinebook.dto;

import com.akash.cinebook.enums.SeatType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record SeatRequest(

        @NotBlank(message = "Seat number is required")
        String seatNumber,

        @NotBlank(message = "Seat row is required")
        String seatRow,

        @NotNull(message = "Seat type is required")
        SeatType type,

        @NotNull(message = "Screen ID is required")
        Long screenId

) {
}
