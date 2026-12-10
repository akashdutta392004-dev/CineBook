
package com.akash.cinebook.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ScreenRequest(

        @NotBlank(message = "Screen name is required")
        String name,

        @NotNull(message = "Total seats is required")
        @Min(value = 1, message = "Screen must have at least one seat")
        Integer totalSeats,

        @NotNull(message = "Theatre ID is required")
        Long theatreId

) {
}
