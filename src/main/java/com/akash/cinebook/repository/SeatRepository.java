
package com.akash.cinebook.repository;

import com.akash.cinebook.entity.Seat;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SeatRepository extends JpaRepository<Seat, Long> {

    List<Seat> findByScreenId(Long screenId);

    boolean existsByScreenIdAndSeatNumber(
            Long screenId, String seatNumber
    );

    boolean existsByScreenId(Long screenId);
}
