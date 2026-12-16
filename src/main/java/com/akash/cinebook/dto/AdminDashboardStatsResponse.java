
package com.akash.cinebook.dto;

import java.math.BigDecimal;

public record AdminDashboardStatsResponse(
        long totalMovies,
        long totalTheatres,
        long totalScreens,
        long totalShows,
        long totalBookings,
        long confirmedBookings,
        long cancelledBookings,
        BigDecimal totalRevenue
) {}
