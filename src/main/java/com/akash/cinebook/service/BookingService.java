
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

        if (request.showSeatIds().stream().distinct().count()
                != request.showSeatIds().size()) {
            throw new IllegalArgumentException(
                    "Duplicate seat IDs are not allowed");
        }

        Show show = showRepository.findById(request.showId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Show not found"));

        List<ShowSeat> selectedSeats =
                showSeatRepository.findAllByIdInAndShowId(
                        request.showSeatIds(), show.getId());

        if (selectedSeats.size() != request.showSeatIds().size()) {
            throw new IllegalArgumentException(
                    "One or more seats are invalid for this show");
        }

        boolean unavailable = selectedSeats.stream()
                .anyMatch(seat -> seat.getStatus() != SeatStatus.AVAILABLE);

        if (unavailable) {
            throw new IllegalArgumentException(
                    "One or more selected seats are already booked");
        }

        List<String> keys = request.showSeatIds().stream()
                .map(seatId ->
                        "cinebook:show:" + show.getId() + ":seat:" + seatId)
                .toList();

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

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found"));

        Show show = showRepository.findById(request.showId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Show not found"));

        List<Long> requestedIds = request.showSeatIds();

        if (requestedIds.size() != requestedIds.stream().distinct().count()) {
            throw new IllegalArgumentException(
                    "Duplicate seat IDs are not allowed");
        }

        List<ShowSeat> selectedSeats =
                showSeatRepository.findAllByIdInAndShowIdForUpdate(
                        requestedIds, show.getId());

        if (selectedSeats.size() != requestedIds.size()) {
            throw new IllegalArgumentException(
                    "One or more seats are invalid for this show");
        }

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

        List<String> redisKeys = selectedSeats.stream()
                .map(seat -> "cinebook:show:"
                        + show.getId()
                        + ":seat:"
                        + seat.getId())
                .toList();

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

        boolean unavailable = selectedSeats.stream()
                .anyMatch(seat -> seat.getStatus() != SeatStatus.AVAILABLE);

        if (unavailable) {
            throw new IllegalArgumentException(
                    "One or more selected seats are already booked");
        }

        BigDecimal totalAmount = show.getTicketPrice()
                .multiply(BigDecimal.valueOf(selectedSeats.size()));

        Booking booking = new Booking();
        booking.setUser(user);
        booking.setShow(show);
        booking.setTotalAmount(totalAmount);
        booking.setStatus(BookingStatus.CONFIRMED);

        Booking savedBooking = bookingRepository.save(booking);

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

        List<String> seatNumbers = selectedSeats.stream()
                .map(seat -> seat.getSeat().getSeatNumber())
                .toList();

        return buildBookingResponse(savedBooking, seatNumbers);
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

                    return buildBookingResponse(booking, seatNumbers);
                })
                .toList();
    }

    private BookingResponse buildBookingResponse(
            Booking booking,
            List<String> seatNumbers
    ) {

        Show show = booking.getShow();
        Movie movie = show.getMovie();
        Screen screen = show.getScreen();
        Theatre theatre = screen.getTheatre();

        return new BookingResponse(
                booking.getId(),
                show.getId(),

                movie.getTitle(),
                movie.getPosterUrl(),
                movie.getLanguage(),
                movie.getDurationMinutes(),

                show.getStartTime(),
                show.getEndTime(),

                theatre.getName(),
                theatre.getCity(),
                theatre.getAddress(),
                screen.getName(),

                seatNumbers,
                booking.getTotalAmount(),
                booking.getStatus(),
                booking.getBookingTime()
        );
    }

    @Transactional
    public CancelBookingResponse cancelBooking(
            Long bookingId,
            String userEmail
    ) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Booking not found"));

        if (!booking.getUser().getEmail().equals(userEmail)) {
            throw new IllegalArgumentException(
                    "You are not authorized to cancel this booking");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new IllegalArgumentException(
                    "Booking is already cancelled");
        }

        List<BookingSeat> bookingSeats =
                bookingSeatRepository.findByBookingIdWithShowSeat(bookingId);

        for (BookingSeat bookingSeat : bookingSeats) {
            bookingSeat.getShowSeat().setStatus(SeatStatus.AVAILABLE);
        }

        booking.setStatus(BookingStatus.CANCELLED);

        return new CancelBookingResponse(
                booking.getId(),
                booking.getStatus(),
                "Booking cancelled successfully"
        );
    }
}
