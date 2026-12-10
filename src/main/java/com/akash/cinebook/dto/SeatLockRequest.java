
package com.akash.cinebook.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record SeatLockRequest(

        @NotNull(message = "Show ID is required")
        Long showId,

        @NotEmpty(message = "At least one seat must be selected")
        @Size(max = 10, message = "You can lock a maximum of 10 seats at a time")
        List<Long> showSeatIds

) {
}
