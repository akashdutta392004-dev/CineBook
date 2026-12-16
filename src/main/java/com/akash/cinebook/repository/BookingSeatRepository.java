
package com.akash.cinebook.repository;

import com.akash.cinebook.entity.BookingSeat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BookingSeatRepository extends JpaRepository<BookingSeat, Long> {

    List<BookingSeat> findByBookingId(Long bookingId);

    @Query("""
        SELECT bs FROM BookingSeat bs
        JOIN FETCH bs.showSeat ss
        JOIN FETCH ss.seat
        WHERE bs.booking.id = :bookingId
    """)
    List<BookingSeat> findByBookingIdWithShowSeat(
            @Param("bookingId") Long bookingId
    );
}
