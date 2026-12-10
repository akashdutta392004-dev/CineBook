
package com.akash.cinebook.service;

import com.akash.cinebook.dto.BookingRequest;
import com.akash.cinebook.dto.BookingResponse;
import com.akash.cinebook.dto.CancelBookingResponse;
import com.akash.cinebook.dto.SeatLockRequest;
import com.akash.cinebook.entity.*;
import com.akash.cinebook.enums.BookingStatus;
import com.akash.cinebook.enums.SeatStatus;
import com.akash.cinebook.exception.ResourceNotFoundException;
import com.akash.cinebook.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final BookingSeatRepository bookingSeatRepository;
    private final ShowSeatRepository showSeatRepository;
    private final ShowRepository showRepository;
    private final UserRepository userRepository;
    private final RedisService redisService;

    public BookingService(
            BookingRepository bookingRepository,
            BookingSeatRepository bookingSeatRepository,
            ShowSeatRepository showSeatRepository,
            ShowRepository showRepository,
            UserRepository userRepository,
            RedisService redisService
    ) {
        this.bookingRepository = bookingRepository;
        this.bookingSeatRepository = bookingSeatRepository;
        this.showSeatRepository = showSeatRepository;
        this.showRepository = showRepository;
        this.userRepository = userRepository;
        this.redisService = redisService;
    }

    public void lockSeats(SeatLockRequest request, String userEmail) {

        // Reject duplicate seat IDs
        if (request.showSeatIds().stream().distinct().count()
                != request.showSeatIds().size()) {
            throw new IllegalArgumentException(
                    "Duplicate seat IDs are not allowed");
        }

        // 1. Verify that the show exists
        Show show = showRepository.findById(request.showId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Show not found"));

        // 2. Verify all requested seats belong to this show
        List<ShowSeat> selectedSeats =
                showSeatRepository.findAllByIdInAndShowId(
                        request.showSeatIds(), show.getId());

        if (selectedSeats.size() != request.showSeatIds().size()) {
            throw new IllegalArgumentException(
                    "One or more seats are invalid for this show");
        }

        // 3. Check that seats are available in the database
        boolean unavailable = selectedSeats.stream()
                .anyMatch(seat -> seat.getStatus() != SeatStatus.AVAILABLE);

        if (unavailable) {
            throw new IllegalArgumentException(
                    "One or more selected seats are already booked");
        }

        // 4. Build unique Redis keys
        List<String> keys = request.showSeatIds().stream()
                .map(seatId ->
                        "cinebook:show:" + show.getId() + ":seat:" + seatId)
                .toList();

        // 5. Atomically acquire all temporary locks for 5 minutes
        boolean locked = redisService.lockMultipleSeats(
                keys,
                userEmail,
                Duration.ofMinutes(5)
        );

        if (!locked) {
            throw new IllegalArgumentException(
                    "One or more selected seats are temporarily locked");
        }
    }

    @Transactional
    public BookingResponse createBooking(
            BookingRequest request,
            String userEmail
    ) {

        // 1. Find the authenticated customer
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found"));

        // 2. Find the requested show
        Show show = showRepository.findById(request.showId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Show not found"));

        // 3. Reject duplicate seat IDs
        List<Long> requestedIds = request.showSeatIds();

        if (requestedIds.size() != requestedIds.stream().distinct().count()) {
            throw new IllegalArgumentException(
                    "Duplicate seat IDs are not allowed");
        }

        // 4. Lock selected seats in the database
        List<ShowSeat> selectedSeats =
                showSeatRepository.findAllByIdInAndShowIdForUpdate(
                        requestedIds, show.getId());

        // 5. Verify all requested seats exist and belong to this show
        if (selectedSeats.size() != requestedIds.size()) {
            throw new IllegalArgumentException(
                    "One or more seats are invalid for this show");
        }

        // 6. Verify that the authenticated customer owns every Redis lock
        for (ShowSeat seat : selectedSeats) {

            String redisKey = "cinebook:show:"
                    + show.getId()
                    + ":seat:"
                    + seat.getId();

            String lockOwner = redisService.getSeatLockOwner(redisKey);

            if (!userEmail.equals(lockOwner)) {
                throw new IllegalArgumentException(
                        "You must temporarily lock all selected seats before booking");
            }
        }

        // 7. Prepare Redis keys for cleanup
        List<String> redisKeys = selectedSeats.stream()
                .map(seat -> "cinebook:show:"
                        + show.getId()
                        + ":seat:"
                        + seat.getId())
                .toList();

        // 8. Release Redis locks after transaction completion
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCompletion(int status) {

                        for (String key : redisKeys) {
                            try {
                                redisService.unlockSeat(key, userEmail);
                            } catch (RuntimeException e) {
                                // Redis TTL will release the lock
                                // if cleanup fails.
                            }
                        }
                    }
                }
        );

        // 9. Verify all seats are available in MySQL
        boolean unavailable = selectedSeats.stream()
                .anyMatch(seat -> seat.getStatus() != SeatStatus.AVAILABLE);

        if (unavailable) {
            throw new IllegalArgumentException(
                    "One or more selected seats are already booked");
        }

        // 10. Calculate the total amount on the backend
        BigDecimal totalAmount = show.getTicketPrice()
                .multiply(BigDecimal.valueOf(selectedSeats.size()));

        // 11. Create the main booking
        Booking booking = new Booking();
        booking.setUser(user);
        booking.setShow(show);
        booking.setTotalAmount(totalAmount);
        booking.setStatus(BookingStatus.CONFIRMED);

        Booking savedBooking = bookingRepository.save(booking);

        // 12. Create booking-seat records and mark seats as booked
        List<BookingSeat> bookingSeats = selectedSeats.stream()
                .map(showSeat -> {
                    BookingSeat bookingSeat = new BookingSeat();
                    bookingSeat.setBooking(savedBooking);
                    bookingSeat.setShowSeat(showSeat);

                    showSeat.setStatus(SeatStatus.BOOKED);

                    return bookingSeat;
                })
                .toList();

        bookingSeatRepository.saveAll(bookingSeats);
        showSeatRepository.saveAll(selectedSeats);

        // 13. Prepare the response
        List<String> seatNumbers = selectedSeats.stream()
                .map(seat -> seat.getSeat().getSeatNumber())
                .toList();

        return new BookingResponse(
                savedBooking.getId(),
                show.getId(),
                show.getMovie().getTitle(),
                seatNumbers,
                totalAmount,
                savedBooking.getStatus(),
                savedBooking.getBookingTime()
        );
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings(String userEmail) {

        List<Booking> bookings =
                bookingRepository.findByUserEmail(userEmail);

        return bookings.stream()
                .map(booking -> {

                    List<String> seatNumbers = bookingSeatRepository
                            .findByBookingId(booking.getId())
                            .stream()
                            .map(bookingSeat -> bookingSeat.getShowSeat()
                                    .getSeat()
                                    .getSeatNumber())
                            .toList();

                    return new BookingResponse(
                            booking.getId(),
                            booking.getShow().getId(),
                            booking.getShow().getMovie().getTitle(),
                            seatNumbers,
                            booking.getTotalAmount(),
                            booking.getStatus(),
                            booking.getBookingTime()
                    );
                })
                .toList();
    }

    @Transactional
    public CancelBookingResponse cancelBooking(
            Long bookingId,
            String userEmail
    ) {

        // 1. Find the booking
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Booking not found"));

        // 2. Verify ownership
        if (!booking.getUser().getEmail().equals(userEmail)) {
            throw new IllegalArgumentException(
                    "You are not authorized to cancel this booking");
        }

        // 3. Prevent repeated cancellation
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new IllegalArgumentException(
                    "Booking is already cancelled");
        }

        // 4. Retrieve all seats associated with this booking
        List<BookingSeat> bookingSeats =
                bookingSeatRepository.findByBookingIdWithShowSeat(bookingId);

        // 5. Release the seats
        for (BookingSeat bookingSeat : bookingSeats) {
            bookingSeat.getShowSeat().setStatus(SeatStatus.AVAILABLE);
        }

        // 6. Update booking status
        booking.setStatus(BookingStatus.CANCELLED);

        return new CancelBookingResponse(
                booking.getId(),
                booking.getStatus(),
                "Booking cancelled successfully"
        );
    }
}
