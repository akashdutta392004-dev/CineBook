
package com.akash.cinebook.controller;

import com.akash.cinebook.dto.MovieRequest;
import com.akash.cinebook.entity.Movie;
import com.akash.cinebook.service.MovieService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/v1/movies")
public class MovieController {

    private final MovieService movieService;

    public MovieController(MovieService movieService) {
        this.movieService = movieService;
    }

    // Add movie
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Movie addMovie(@Valid @RequestBody MovieRequest request) {
        return movieService.addMovie(request);
    }

    // Get all movies
    @GetMapping
    public List<Movie> getAllMovies() {
        return movieService.getAllMovies();
    }

    // Get movie by ID
    @GetMapping("/{id}")
    public Movie getMovieById(@PathVariable Long id) {
        return movieService.getMovieById(id);
    }

    // Update movie
    @PutMapping("/{id}")
    public Movie updateMovie(
            @PathVariable Long id,
            @Valid
            @RequestBody MovieRequest request) {
        return movieService.updateMovie(id, request);
    }

    // Delete movie
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMovie(@PathVariable Long id) {
        movieService.deleteMovie(id);
    }
}
