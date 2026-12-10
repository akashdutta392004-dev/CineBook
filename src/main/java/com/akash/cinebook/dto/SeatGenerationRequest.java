
package com.akash.cinebook.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record SeatGenerationRequest(

        @NotNull
        @Min(1)
        @Max(26)
        Integer numberOfRows,

        @NotNull
        @Min(1)
        @Max(50)
        Integer seatsPerRow

) {
}
