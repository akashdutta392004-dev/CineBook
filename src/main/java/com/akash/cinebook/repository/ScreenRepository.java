
package com.akash.cinebook.repository;

import com.akash.cinebook.entity.Screen;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ScreenRepository
        extends JpaRepository<Screen, Long> {

    List<Screen> findByTheatreId(Long theatreId);
}