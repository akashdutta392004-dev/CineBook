package com.akash.cinebook.repository;

import com.akash.cinebook.entity.ShowSeat;
import com.akash.cinebook.enums.SeatStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ShowSeatRepository extends JpaRepository<ShowSeat, Long> {

    List<ShowSeat> findByShowId(Long showId);

    List<ShowSeat> findByShowIdAndStatus(
            Long showId,
            SeatStatus status
    );

    boolean existsByShowIdAndSeatId(Long showId, Long seatId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
    SELECT ss FROM ShowSeat ss
    WHERE ss.id IN :ids
    AND ss.show.id = :showId
""")
    List<ShowSeat> findAllByIdInAndShowIdForUpdate(
            @Param("ids") List<Long> ids,
            @Param("showId") Long showId
    );

    List<ShowSeat> findAllByIdInAndShowId(
            List<Long> ids,
            Long showId
    );
}