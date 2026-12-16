package com.akash.cinebook.service;

import com.akash.cinebook.dto.ScreenRequest;
import com.akash.cinebook.entity.Screen;
import com.akash.cinebook.entity.Theatre;
import com.akash.cinebook.entity.Seat;
import com.akash.cinebook.exception.ResourceNotFoundException;
import com.akash.cinebook.repository.ScreenRepository;
import com.akash.cinebook.repository.SeatRepository;
import com.akash.cinebook.repository.ShowRepository;
import com.akash.cinebook.repository.TheatreRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ScreenService {

    private final ScreenRepository screenRepository;
    private final TheatreRepository theatreRepository;
    private final SeatRepository seatRepository;
    private final ShowRepository showRepository;

    public ScreenService(
            ScreenRepository screenRepository,
            TheatreRepository theatreRepository,
            SeatRepository seatRepository,
            ShowRepository showRepository) {
        this.screenRepository = screenRepository;
        this.theatreRepository = theatreRepository;
        this.seatRepository = seatRepository;
        this.showRepository = showRepository;
    }

    public Screen addScreen(ScreenRequest request) {
        Theatre theatre = theatreRepository.findById(request.theatreId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Theatre not found with ID: " + request.theatreId()
                        ));

        Screen screen = new Screen();
        screen.setName(request.name());
        screen.setTotalSeats(request.totalSeats());
        screen.setTheatre(theatre);

        return screenRepository.save(screen);
    }

    public List<Screen> getAllScreens() {
        return screenRepository.findAll();
    }

    public Screen getScreenById(Long id) {
        return screenRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Screen not found with ID: " + id
                        ));
    }

    public List<Screen> getScreensByTheatre(Long theatreId) {
        if (!theatreRepository.existsById(theatreId)) {
            throw new ResourceNotFoundException(
                    "Theatre not found with ID: " + theatreId
            );
        }

        return screenRepository.findByTheatreId(theatreId);
    }

    @Transactional
    public Screen updateScreen(Long id, ScreenRequest request) {
        Screen screen = getScreenById(id);

        Theatre theatre = theatreRepository.findById(request.theatreId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Theatre not found with ID: " + request.theatreId()
                        ));

        List<Seat> existingSeats = seatRepository.findByScreenId(id);

        if (!existingSeats.isEmpty()
                && !screen.getTotalSeats().equals(request.totalSeats())) {
            throw new IllegalArgumentException(
                    "Cannot change screen capacity after seats have been generated."
            );
        }

        if (showRepository.existsByScreenId(id)
                && !screen.getTheatre().getId().equals(request.theatreId())) {
            throw new IllegalArgumentException(
                    "Cannot move a screen to another theatre after shows have been scheduled."
            );
        }

        screen.setName(request.name());
        screen.setTotalSeats(request.totalSeats());
        screen.setTheatre(theatre);

        return screenRepository.save(screen);
    }

    @Transactional
    public void deleteScreen(Long id) {
        Screen screen = getScreenById(id);

        if (showRepository.existsByScreenId(id)) {
            throw new IllegalArgumentException(
                    "Cannot delete this screen because it has scheduled shows "
                            + "or booking history."
            );
        }

        List<Seat> seats = seatRepository.findByScreenId(id);

        if (!seats.isEmpty()) {
            seatRepository.deleteAll(seats);
        }

        screenRepository.delete(screen);
    }
}