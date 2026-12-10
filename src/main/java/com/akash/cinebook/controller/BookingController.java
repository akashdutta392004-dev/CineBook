
package com.akash.cinebook.controller;

import com.akash.cinebook.dto.BookingRequest;
import com.akash.cinebook.dto.BookingResponse;
import com.akash.cinebook.service.BookingService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import com.akash.cinebook.dto.CancelBookingResponse;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import com.akash.cinebook.dto.SeatLockRequest;
import java.util.List;

@RestController
@RequestMapping("/api/v1/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/lock")
    public ResponseEntity<String> lockSeats(
            @Valid @RequestBody SeatLockRequest request,
            Authentication authentication
    ) {
        String userEmail = authentication.getName();

        bookingService.lockSeats(request, userEmail);

        return ResponseEntity.ok(
                "Seats temporarily locked for 5 minutes"
        );
    }

    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(
            @Valid @RequestBody BookingRequest request,
            Authentication authentication
    ) {
        String userEmail = authentication.getName();

        BookingResponse response =
                bookingService.createBooking(request, userEmail);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
    @GetMapping("/my")
    public ResponseEntity<List<BookingResponse>> getMyBookings(
            Authentication authentication
    ) {
        String userEmail = authentication.getName();

        List<BookingResponse> bookings =
                bookingService.getMyBookings(userEmail);

        return ResponseEntity.ok(bookings);
    }
    @DeleteMapping("/{bookingId}")
    public ResponseEntity<CancelBookingResponse> cancelBooking(
            @PathVariable Long bookingId,
            Authentication authentication
    ) {
        String userEmail = authentication.getName();

        CancelBookingResponse response =
                bookingService.cancelBooking(bookingId, userEmail);

        return ResponseEntity.ok(response);
    }
}
