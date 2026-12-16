
package com.akash.cinebook.controller;

import com.akash.cinebook.dto.AdminBookingResponse;
import com.akash.cinebook.dto.AdminDashboardStatsResponse;
import com.akash.cinebook.enums.BookingStatus;
import com.akash.cinebook.service.AdminService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard/stats")
    public AdminDashboardStatsResponse getDashboardStats() {
        return adminService.getDashboardStats();
    }

    @GetMapping("/bookings")
    public List<AdminBookingResponse> getAllBookings(
            @RequestParam(required = false) BookingStatus status
    ) {
        return adminService.getAllBookings(status);
    }

    @GetMapping("/bookings/{bookingId}")
    public AdminBookingResponse getBookingById(
            @PathVariable Long bookingId
    ) {
        return adminService.getBookingById(bookingId);
    }
}
