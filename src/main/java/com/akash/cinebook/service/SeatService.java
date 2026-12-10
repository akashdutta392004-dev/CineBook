
package com.akash.cinebook.service;

import com.akash.cinebook.dto.SeatRequest;
import com.akash.cinebook.entity.Screen;
import com.akash.cinebook.entity.Seat;
import com.akash.cinebook.exception.ResourceNotFoundException;
import com.akash.cinebook.repository.ScreenRepository;
import com.akash.cinebook.repository.SeatRepository;
import org.springframework.stereotype.Service;
import com.akash.cinebook.dto.SeatGenerationRequest;
import com.akash.cinebook.enums.SeatType;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class SeatService {

    private final SeatRepository seatRepository;
    private final ScreenRepository screenRepository;

    public SeatService(
            SeatRepository seatRepository,
            ScreenRepository screenRepository) {
        this.seatRepository = seatRepository;
        this.screenRepository = screenRepository;
    }

    public Seat addSeat(SeatRequest request) {

        Screen screen = screenRepository.findById(request.screenId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Screen not found with ID: " + request.screenId()
                        ));

        if (seatRepository.existsByScreenIdAndSeatNumber(
                request.screenId(), request.seatNumber())) {
            throw new IllegalArgumentException(
                    "Seat " + request.seatNumber()
                            + " already exists in this screen"
            );
        }

        Seat seat = new Seat();
        seat.setSeatNumber(request.seatNumber());
        seat.setSeatRow(request.seatRow());
        seat.setType(request.type());
        seat.setScreen(screen);

        return seatRepository.save(seat);
    }

    public List<Seat> getAllSeats() {
        return seatRepository.findAll();
    }

    public Seat getSeatById(Long id) {
        return seatRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Seat not found with ID: " + id
                        ));
    }

    public List<Seat> getSeatsByScreen(Long screenId) {

        if (!screenRepository.existsById(screenId)) {
            throw new ResourceNotFoundException(
                    "Screen not found with ID: " + screenId
            );
        }

        return seatRepository.findByScreenId(screenId);
    }


    @Transactional
    public List<Seat> generateSeats(
            Long screenId,
            SeatGenerationRequest request) {

        Screen screen = screenRepository.findById(screenId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Screen not found with ID: " + screenId
                        ));

        if (seatRepository.existsByScreenId(screenId)) {
            throw new IllegalArgumentException(
                    "Seats have already been generated for this screen"
            );
        }

        int totalSeats =
                request.numberOfRows() * request.seatsPerRow();

        if (totalSeats != screen.getTotalSeats()) {
            throw new IllegalArgumentException(
                    "Generated seat count must match screen capacity. Expected: "
                            + screen.getTotalSeats()
            );
        }

        List<Seat> seats = new java.util.ArrayList<>();

        for (int row = 0; row < request.numberOfRows(); row++) {

            String rowName = String.valueOf((char) ('A' + row));

            for (int number = 1;
                 number <= request.seatsPerRow();
                 number++) {

                Seat seat = new Seat();

                seat.setSeatRow(rowName);
                seat.setSeatNumber(rowName + number);
                seat.setType(SeatType.REGULAR);
                seat.setScreen(screen);

                seats.add(seat);
            }
        }

        return seatRepository.saveAll(seats);
    }

}
