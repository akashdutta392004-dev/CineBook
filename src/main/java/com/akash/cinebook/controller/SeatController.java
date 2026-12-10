
package com.akash.cinebook.controller;

import com.akash.cinebook.dto.SeatRequest;
import com.akash.cinebook.entity.Seat;
import com.akash.cinebook.service.SeatService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import com.akash.cinebook.dto.SeatGenerationRequest;
import com.akash.cinebook.dto.SeatGenerationRequest;

import java.util.List;

@RestController
@RequestMapping("/api/v1/seats")
public class SeatController {

    private final SeatService seatService;

    public SeatController(SeatService seatService) {
        this.seatService = seatService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Seat addSeat(@Valid @RequestBody SeatRequest request) {
        return seatService.addSeat(request);
    }

    @GetMapping
    public List<Seat> getAllSeats() {
        return seatService.getAllSeats();
    }

    @GetMapping("/{id}")
    public Seat getSeatById(@PathVariable Long id) {
        return seatService.getSeatById(id);
    }

    @GetMapping("/screen/{screenId}")
    public List<Seat> getSeatsByScreen(
            @PathVariable Long screenId) {
        return seatService.getSeatsByScreen(screenId);
    }


    @PostMapping("/screen/{screenId}/generate")
    public List<Seat> generateSeats(
            @PathVariable Long screenId,
            @Valid @RequestBody SeatGenerationRequest request) {

        return seatService.generateSeats(screenId, request);
    }

}
