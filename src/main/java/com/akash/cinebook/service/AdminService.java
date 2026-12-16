
package com.akash.cinebook.service;

import com.akash.cinebook.dto.AdminBookingResponse;
import com.akash.cinebook.dto.AdminDashboardStatsResponse;
import com.akash.cinebook.entity.Booking;
import com.akash.cinebook.entity.BookingSeat;
import com.akash.cinebook.enums.BookingStatus;
import com.akash.cinebook.exception.ResourceNotFoundException;
import com.akash.cinebook.repository.BookingRepository;
import com.akash.cinebook.repository.BookingSeatRepository;
import com.akash.cinebook.repository.MovieRepository;
import com.akash.cinebook.repository.ScreenRepository;
import com.akash.cinebook.repository.ShowRepository;
import com.akash.cinebook.repository.TheatreRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class AdminService {

    private final MovieRepository movieRepository;
    private final TheatreRepository theatreRepository;
    private final ScreenRepository screenRepository;
    private final ShowRepository showRepository;
    private final BookingRepository bookingRepository;
    private final BookingSeatRepository bookingSeatRepository;

    public AdminService(
            MovieRepository movieRepository,
            TheatreRepository theatreRepository,
            ScreenRepository screenRepository,
            ShowRepository showRepository,
            BookingRepository bookingRepository,
            BookingSeatRepository bookingSeatRepository
    ) {
        this.movieRepository = movieRepository;
        this.theatreRepository = theatreRepository;
        this.screenRepository = screenRepository;
        this.showRepository = showRepository;
        this.bookingRepository = bookingRepository;
        this.bookingSeatRepository = bookingSeatRepository;
    }

    public AdminDashboardStatsResponse getDashboardStats() {

        List<Booking> bookings = bookingRepository.findAll();

        long confirmed = bookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.CONFIRMED)
                .count();

        long cancelled = bookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.CANCELLED)
                .count();

        BigDecimal revenue = bookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.CONFIRMED)
                .map(Booking::getTotalAmount)
                .filter(amount -> amount != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new AdminDashboardStatsResponse(
                movieRepository.count(),
                theatreRepository.count(),
                screenRepository.count(),
                showRepository.count(),
                bookings.size(),
                confirmed,
                cancelled,
                revenue
        );
    }

    @Transactional(readOnly = true)
    public List<AdminBookingResponse> getAllBookings(BookingStatus status) {

        List<Booking> bookings = status == null
                ? bookingRepository.findAllWithDetails()
                : bookingRepository.findAllByStatusWithDetails(status);

        return bookings.stream()
                .map(this::buildBookingResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminBookingResponse getBookingById(Long bookingId) {

        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Booking not found with ID: " + bookingId
                        ));

        return buildBookingResponse(booking);
    }

    private AdminBookingResponse buildBookingResponse(Booking booking) {

        var show = booking.getShow();
        var movie = show.getMovie();
        var screen = show.getScreen();
        var theatre = screen.getTheatre();

        List<String> seatNumbers = bookingSeatRepository
                .findByBookingIdWithShowSeat(booking.getId())
                .stream()
                .map(BookingSeat::getShowSeat)
                .map(showSeat -> showSeat.getSeat().getSeatNumber())
                .sorted()
                .toList();

        return new AdminBookingResponse(
                booking.getId(),
                booking.getUser().getName(),
                booking.getUser().getEmail(),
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
}
