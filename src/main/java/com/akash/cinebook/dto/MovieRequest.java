
package com.akash.cinebook.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record MovieRequest(

        @NotBlank(message = "Movie title is required")
        @Size(max = 150, message = "Title cannot exceed 150 characters")
        String title,

        String description,

        @NotBlank(message = "Genre is required")
        String genre,

        @NotNull(message = "Duration is required")
        @Min(value = 1, message = "Duration must be greater than zero")
        Integer durationMinutes,

        @NotBlank(message = "Language is required")
        String language,

        @NotNull(message = "Release date is required")
        LocalDate releaseDate
) {
}
