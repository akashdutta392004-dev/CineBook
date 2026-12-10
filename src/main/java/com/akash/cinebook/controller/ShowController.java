package com.akash.cinebook.controller;

import com.akash.cinebook.dto.ShowRequest;
import com.akash.cinebook.entity.Show;
import com.akash.cinebook.service.ShowService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import com.akash.cinebook.dto.ShowSeatResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@RestController
@RequestMapping("/api/v1/shows")
public class ShowController {

    private final ShowService showService;

    public ShowController(ShowService showService) {
        this.showService = showService;
    }

    // Create a new show
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Show createShow(@Valid @RequestBody ShowRequest request) {
        return showService.createShow(request);
    }

    // Get all shows
    @GetMapping
    public List<Show> getAllShows() {
        return showService.getAllShows();
    }

    // Get show by ID
    @GetMapping("/{id}")
    public Show getShowById(@PathVariable Long id) {
        return showService.getShowById(id);
    }
    @GetMapping("/{showId}/seats")
    public ResponseEntity<List<ShowSeatResponse>> getSeatsByShowId(
            @PathVariable Long showId) {

        return ResponseEntity.ok(showService.getSeatsByShowId(showId));
    }
}