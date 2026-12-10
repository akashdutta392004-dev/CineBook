
package com.akash.cinebook.service;

import com.akash.cinebook.dto.ShowRequest;
import com.akash.cinebook.entity.Movie;
import com.akash.cinebook.entity.Screen;
import com.akash.cinebook.entity.Seat;
import com.akash.cinebook.entity.Show;
import com.akash.cinebook.entity.ShowSeat;
import com.akash.cinebook.exception.ResourceNotFoundException;
import com.akash.cinebook.repository.MovieRepository;
import com.akash.cinebook.repository.ScreenRepository;
import com.akash.cinebook.repository.SeatRepository;
import com.akash.cinebook.repository.ShowRepository;
import com.akash.cinebook.repository.ShowSeatRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.akash.cinebook.dto.ShowSeatResponse;
import com.akash.cinebook.enums.SeatType;

import java.util.List;

@Service
public class ShowService {

    private final ShowRepository showRepository;
    private final MovieRepository movieRepository;
    private final ScreenRepository screenRepository;
    private final SeatRepository seatRepository;
    private final ShowSeatRepository showSeatRepository;

    public ShowService(
            ShowRepository showRepository,
            MovieRepository movieRepository,
            ScreenRepository screenRepository,
            SeatRepository seatRepository,
            ShowSeatRepository showSeatRepository
    ) {
        this.showRepository = showRepository;
        this.movieRepository = movieRepository;
        this.screenRepository = screenRepository;
        this.seatRepository = seatRepository;
        this.showSeatRepository = showSeatRepository;
    }

    @Transactional
    public Show createShow(ShowRequest request) {

        // Validate show timing
        if (!request.endTime().isAfter(request.startTime())) {
            throw new IllegalArgumentException(
                    "Show end time must be after start time"
            );
        }

        // Find movie
        Movie movie = movieRepository.findById(request.movieId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Movie not found")
                );

        // Find screen
        Screen screen = screenRepository.findById(request.screenId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Screen not found")
                );

        // Check whether another show overlaps on this screen
        boolean overlappingShow =
                showRepository
                        .existsByScreenIdAndStartTimeLessThanAndEndTimeGreaterThan(
                                request.screenId(),
                                request.endTime(),
                                request.startTime()
                        );

        if (overlappingShow) {
            throw new IllegalArgumentException(
                    "Another show is already scheduled during this time"
            );
        }

        // Create show
        Show show = new Show();
        show.setMovie(movie);
        show.setScreen(screen);
        show.setStartTime(request.startTime());
        show.setEndTime(request.endTime());
        show.setTicketPrice(request.ticketPrice());

        // Save show first to generate its ID
        Show savedShow = showRepository.save(show);

        // Generate inventory for this show
        generateShowSeats(savedShow);

        return savedShow;
    }

    private void generateShowSeats(Show show) {

        // Get all physical seats belonging to this show's screen
        List<Seat> seats =
                seatRepository.findByScreenId(show.getScreen().getId());

        // Create one ShowSeat record for every physical seat
        List<ShowSeat> showSeats = seats.stream()
                .map(seat -> {
                    ShowSeat showSeat = new ShowSeat();

                    showSeat.setShow(show);
                    showSeat.setSeat(seat);

                    return showSeat;
                })
                .toList();

        // Save all show-specific seats
        showSeatRepository.saveAll(showSeats);
    }

    public List<Show> getAllShows() {
        return showRepository.findAll();
    }

    public Show getShowById(Long id) {
        return showRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Show not found")
                );
    }

    public List<ShowSeatResponse> getSeatsByShowId(Long showId) {

        // Verify that the show exists
        if (!showRepository.existsById(showId)) {
            throw new ResourceNotFoundException("Show not found");
        }

        // Fetch all seats belonging to this show
        List<ShowSeat> showSeats = showSeatRepository.findByShowId(showId);

        // Convert entities into response DTOs
        return showSeats.stream()
                .map(showSeat -> new ShowSeatResponse(
                        showSeat.getId(),
                        showSeat.getSeat().getSeatNumber(),
                        showSeat.getSeat().getSeatType(),
                        showSeat.getStatus()
                ))
                .toList();
    }
}
