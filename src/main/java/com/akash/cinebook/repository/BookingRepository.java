
package com.akash.cinebook.repository;

import com.akash.cinebook.entity.Booking;
import com.akash.cinebook.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByUserEmail(String email);

    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.user
        JOIN FETCH b.show s
        JOIN FETCH s.movie
        JOIN FETCH s.screen sc
        JOIN FETCH sc.theatre
        ORDER BY b.bookingTime DESC
    """)
    List<Booking> findAllWithDetails();

    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.user
        JOIN FETCH b.show s
        JOIN FETCH s.movie
        JOIN FETCH s.screen sc
        JOIN FETCH sc.theatre
        WHERE b.status = :status
        ORDER BY b.bookingTime DESC
    """)
    List<Booking> findAllByStatusWithDetails(
            @Param("status") BookingStatus status
    );

    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.user
        JOIN FETCH b.show s
        JOIN FETCH s.movie
        JOIN FETCH s.screen sc
        JOIN FETCH sc.theatre
        WHERE b.id = :bookingId
    """)
    Optional<Booking> findByIdWithDetails(
            @Param("bookingId") Long bookingId
    );
}
