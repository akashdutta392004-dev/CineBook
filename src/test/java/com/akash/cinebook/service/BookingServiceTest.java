
package com.akash.cinebook.service;


import com.akash.cinebook.dto.BookingRequest;
import com.akash.cinebook.dto.BookingResponse;
import com.akash.cinebook.entity.*;
import com.akash.cinebook.enums.BookingStatus;
import com.akash.cinebook.enums.SeatStatus;
import com.akash.cinebook.repository.*;
import com.akash.cinebook.dto.CancelBookingResponse;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private BookingSeatRepository bookingSeatRepository;

    @Mock
    private ShowSeatRepository showSeatRepository;

    @Mock
    private ShowRepository showRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RedisService redisService;

    @InjectMocks
    private BookingService bookingService;

    @BeforeEach
    void setUp() {
        TransactionSynchronizationManager.initSynchronization();
    }

    @AfterEach
    void tearDown() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            for (TransactionSynchronization synchronization :
                    TransactionSynchronizationManager.getSynchronizations()) {

                synchronization.afterCompletion(
                        TransactionSynchronization.STATUS_COMMITTED
                );
            }

            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void shouldSuccessfullyCreateBooking() {

        // Arrange: Prepare test data

        String userEmail = "customer@test.com";

        BookingRequest request = new BookingRequest(
                10L,
                List.of(1L, 2L)
        );

        User user = mock(User.class);

        Show show = mock(Show.class);
        Movie movie = mock(Movie.class);

        when(userRepository.findByEmail(userEmail))
                .thenReturn(Optional.of(user));

        when(showRepository.findById(10L))
                .thenReturn(Optional.of(show));

        when(show.getId()).thenReturn(10L);
        when(show.getTicketPrice()).thenReturn(new BigDecimal("250.00"));
        when(show.getMovie()).thenReturn(movie);
        when(movie.getTitle()).thenReturn("Interstellar");
        Screen screen = mock(Screen.class);
        Theatre theatre = mock(Theatre.class);

        when(show.getScreen()).thenReturn(screen);
        when(screen.getTheatre()).thenReturn(theatre);

        // Prepare two available seats

        Seat seatA1 = mock(Seat.class);
        Seat seatA2 = mock(Seat.class);

        when(seatA1.getSeatNumber()).thenReturn("A1");
        when(seatA2.getSeatNumber()).thenReturn("A2");

        ShowSeat showSeat1 = mock(ShowSeat.class);
        ShowSeat showSeat2 = mock(ShowSeat.class);

        when(showSeat1.getId()).thenReturn(1L);
        when(showSeat2.getId()).thenReturn(2L);

        when(showSeat1.getSeat()).thenReturn(seatA1);
        when(showSeat2.getSeat()).thenReturn(seatA2);

        when(showSeat1.getStatus()).thenReturn(SeatStatus.AVAILABLE);
        when(showSeat2.getStatus()).thenReturn(SeatStatus.AVAILABLE);

        List<ShowSeat> selectedSeats = List.of(
                showSeat1,
                showSeat2
        );

        when(showSeatRepository.findAllByIdInAndShowIdForUpdate(
                request.showSeatIds(), 10L))
                .thenReturn(selectedSeats);

        // Both Redis locks belong to this customer

        when(redisService.getSeatLockOwner(
                "cinebook:show:10:seat:1"))
                .thenReturn(userEmail);

        when(redisService.getSeatLockOwner(
                "cinebook:show:10:seat:2"))
                .thenReturn(userEmail);

        // Prepare saved booking

        Booking savedBooking = mock(Booking.class);

        LocalDateTime bookingTime = LocalDateTime.now();

        when(bookingRepository.save(any(Booking.class)))
                .thenReturn(savedBooking);

        when(savedBooking.getId()).thenReturn(100L);
        when(savedBooking.getBookingTime()).thenReturn(bookingTime);
        when(savedBooking.getStatus()).thenReturn(BookingStatus.CONFIRMED);
        when(savedBooking.getShow()).thenReturn(show);
        when(savedBooking.getTotalAmount())
                .thenReturn(new BigDecimal("500.00"));

        // Act: Execute actual BookingService method

        BookingResponse response =
                bookingService.createBooking(request, userEmail);

        // Assert: Verify the booking response

        assertEquals(100L, response.bookingId());
        assertEquals(10L, response.showId());
        assertEquals("Interstellar", response.movieTitle());

        assertEquals(
                List.of("A1", "A2"),
                response.seatNumbers()
        );

        assertEquals(
                new BigDecimal("500.00"),
                response.totalAmount()
        );

        assertEquals(
                BookingStatus.CONFIRMED,
                response.status()
        );

        assertEquals(bookingTime, response.bookingTime());

        // Verify that the booking was saved

        ArgumentCaptor<Booking> bookingCaptor =
                ArgumentCaptor.forClass(Booking.class);

        verify(bookingRepository).save(bookingCaptor.capture());

        Booking actualBooking = bookingCaptor.getValue();

        assertEquals(user, actualBooking.getUser());
        assertEquals(show, actualBooking.getShow());

        assertEquals(
                new BigDecimal("500.00"),
                actualBooking.getTotalAmount()
        );

        assertEquals(
                BookingStatus.CONFIRMED,
                actualBooking.getStatus()
        );

        // Verify seat records and status updates

        verify(bookingSeatRepository).saveAll(anyList());
        verify(showSeatRepository).saveAll(selectedSeats);

        verify(showSeat1).setStatus(SeatStatus.BOOKED);
        verify(showSeat2).setStatus(SeatStatus.BOOKED);
    }


    @Test
    void shouldRejectBookingWhenSeatIsAlreadyBooked() {

        // Arrange
        String userEmail = "customer@test.com";

        BookingRequest request = new BookingRequest(
                10L,
                List.of(1L)
        );

        User user = mock(User.class);
        Show show = mock(Show.class);

        when(userRepository.findByEmail(userEmail))
                .thenReturn(Optional.of(user));

        when(showRepository.findById(10L))
                .thenReturn(Optional.of(show));

        when(show.getId()).thenReturn(10L);

        // Prepare an already-booked seat
        ShowSeat bookedSeat = mock(ShowSeat.class);

        when(bookedSeat.getId()).thenReturn(1L);
        when(bookedSeat.getStatus()).thenReturn(SeatStatus.BOOKED);

        when(showSeatRepository.findAllByIdInAndShowIdForUpdate(
                request.showSeatIds(), 10L))
                .thenReturn(List.of(bookedSeat));

        // Redis lock belongs to this customer
        when(redisService.getSeatLockOwner(
                "cinebook:show:10:seat:1"))
                .thenReturn(userEmail);

        // Act & Assert
        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> bookingService.createBooking(request, userEmail)
        );

        assertEquals(
                "One or more selected seats are already booked",
                exception.getMessage()
        );

        // Verify no booking was created
        verify(bookingRepository, never()).save(any(Booking.class));

        verify(bookingSeatRepository, never()).saveAll(anyList());

        verify(showSeatRepository, never()).saveAll(anyList());
    }


    @Test
    void shouldRejectBookingWhenSeatDoesNotBelongToShow() {

        // Arrange
        String userEmail = "customer@test.com";

        BookingRequest request = new BookingRequest(
                10L,
                List.of(99L)
        );

        User user = mock(User.class);
        Show show = mock(Show.class);

        when(userRepository.findByEmail(userEmail))
                .thenReturn(Optional.of(user));

        when(showRepository.findById(10L))
                .thenReturn(Optional.of(show));

        when(show.getId()).thenReturn(10L);

        // Repository returns no matching seats for this show
        when(showSeatRepository.findAllByIdInAndShowIdForUpdate(
                request.showSeatIds(), 10L))
                .thenReturn(List.of());

        // Act & Assert
        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> bookingService.createBooking(request, userEmail)
        );

        assertEquals(
                "One or more seats are invalid for this show",
                exception.getMessage()
        );

        // Verify no booking was created
        verify(bookingRepository, never()).save(any(Booking.class));

        verify(bookingSeatRepository, never()).saveAll(anyList());

        verify(showSeatRepository, never()).saveAll(anyList());
    }


    @Test
    void shouldRejectBookingWhenDuplicateSeatIdsAreProvided() {

        // Arrange
        String userEmail = "customer@test.com";

        BookingRequest request = new BookingRequest(
                10L,
                List.of(1L, 1L)
        );

        User user = mock(User.class);
        Show show = mock(Show.class);

        when(userRepository.findByEmail(userEmail))
                .thenReturn(Optional.of(user));

        when(showRepository.findById(10L))
                .thenReturn(Optional.of(show));

        // Act & Assert
        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> bookingService.createBooking(request, userEmail)
        );

        assertEquals(
                "Duplicate seat IDs are not allowed",
                exception.getMessage()
        );

        // Verify database seat lookup and booking creation never happen
        verify(showSeatRepository, never())
                .findAllByIdInAndShowIdForUpdate(anyList(), anyLong());

        verify(bookingRepository, never()).save(any(Booking.class));
    }


    @Test
    void shouldRejectCancellationByAnotherCustomer() {

        // Arrange
        Long bookingId = 100L;

        String bookingOwner = "customer1@test.com";
        String loggedInUser = "customer2@test.com";

        Booking booking = mock(Booking.class);
        User user = mock(User.class);

        when(bookingRepository.findById(bookingId))
                .thenReturn(Optional.of(booking));

        when(booking.getUser()).thenReturn(user);

        when(user.getEmail()).thenReturn(bookingOwner);

        // Act & Assert
        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> bookingService.cancelBooking(bookingId, loggedInUser)
        );

        assertEquals(
                "You are not authorized to cancel this booking",
                exception.getMessage()
        );

        // Verify cancellation did not proceed
        verify(bookingSeatRepository, never())
                .findByBookingIdWithShowSeat(bookingId);

        verify(booking, never()).setStatus(BookingStatus.CANCELLED);
    }


    @Test
    void shouldRejectCancellationWhenBookingIsAlreadyCancelled() {

        // Arrange
        Long bookingId = 100L;
        String userEmail = "customer@test.com";

        Booking booking = mock(Booking.class);
        User user = mock(User.class);

        when(bookingRepository.findById(bookingId))
                .thenReturn(Optional.of(booking));

        when(booking.getUser()).thenReturn(user);
        when(user.getEmail()).thenReturn(userEmail);

        when(booking.getStatus()).thenReturn(BookingStatus.CANCELLED);

        // Act & Assert
        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> bookingService.cancelBooking(bookingId, userEmail)
        );

        assertEquals(
                "Booking is already cancelled",
                exception.getMessage()
        );

        // Verify seats are not retrieved or modified
        verify(bookingSeatRepository, never())
                .findByBookingIdWithShowSeat(bookingId);
    }





}
