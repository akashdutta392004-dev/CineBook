package com.akash.cinebook.repository;

import com.akash.cinebook.entity.Show;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;

public interface ShowRepository extends JpaRepository<Show, Long> {

    boolean existsByScreenId(Long screenId);

    boolean existsByScreenIdAndStartTimeLessThanAndEndTimeGreaterThan(
            Long screenId,
            LocalDateTime newEndTime,
            LocalDateTime newStartTime
    );
}