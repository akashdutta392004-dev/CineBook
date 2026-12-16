package com.akash.cinebook.service;

import com.akash.cinebook.dto.TheatreRequest;
import com.akash.cinebook.entity.Theatre;
import com.akash.cinebook.exception.ResourceNotFoundException;
import com.akash.cinebook.repository.ScreenRepository;
import com.akash.cinebook.repository.TheatreRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TheatreService {

    private final TheatreRepository theatreRepository;
    private final ScreenRepository screenRepository;

    public TheatreService(
            TheatreRepository theatreRepository,
            ScreenRepository screenRepository) {
        this.theatreRepository = theatreRepository;
        this.screenRepository = screenRepository;
    }

    public Theatre addTheatre(TheatreRequest request) {
        Theatre theatre = new Theatre();
        theatre.setName(request.name());
        theatre.setCity(request.city());
        theatre.setAddress(request.address());

        return theatreRepository.save(theatre);
    }

    public List<Theatre> getAllTheatres() {
        return theatreRepository.findAll();
    }

    public Theatre getTheatreById(Long id) {
        return theatreRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Theatre not found with ID: " + id
                        ));
    }

    public Theatre updateTheatre(Long id, TheatreRequest request) {
        Theatre theatre = getTheatreById(id);

        theatre.setName(request.name());
        theatre.setCity(request.city());
        theatre.setAddress(request.address());

        return theatreRepository.save(theatre);
    }

    @Transactional
    public void deleteTheatre(Long id) {
        Theatre theatre = getTheatreById(id);

        if (!screenRepository.findByTheatreId(id).isEmpty()) {
            throw new IllegalArgumentException(
                    "Cannot delete this theatre because it still has screens. "
                            + "Remove its screens first."
            );
        }

        theatreRepository.delete(theatre);
    }
}