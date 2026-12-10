
package com.akash.cinebook.service;

import com.akash.cinebook.dto.ScreenRequest;
import com.akash.cinebook.entity.Screen;
import com.akash.cinebook.entity.Theatre;
import com.akash.cinebook.exception.ResourceNotFoundException;
import com.akash.cinebook.repository.ScreenRepository;
import com.akash.cinebook.repository.TheatreRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ScreenService {

    private final ScreenRepository screenRepository;
    private final TheatreRepository theatreRepository;

    public ScreenService(
            ScreenRepository screenRepository,
            TheatreRepository theatreRepository) {
        this.screenRepository = screenRepository;
        this.theatreRepository = theatreRepository;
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
}
