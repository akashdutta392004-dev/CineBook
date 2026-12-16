
package com.akash.cinebook.service;

import com.akash.cinebook.dto.MovieRequest;
import com.akash.cinebook.entity.Movie;
import com.akash.cinebook.repository.MovieRepository;
import com.akash.cinebook.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MovieService {

    private final MovieRepository movieRepository;

    public MovieService(MovieRepository movieRepository) {
        this.movieRepository = movieRepository;
    }

    // Add movie
    public Movie addMovie(MovieRequest request) {
        Movie movie = new Movie();

        movie.setTitle(request.title());
        movie.setDescription(request.description());
        movie.setGenre(request.genre());
        movie.setDurationMinutes(request.durationMinutes());
        movie.setLanguage(request.language());
        movie.setReleaseDate(request.releaseDate());

        movie.setPosterUrl(request.posterUrl());
        movie.setBackdropUrl(request.backdropUrl());
        movie.setRating(request.rating());
        movie.setFeatured(
                request.featured() != null ? request.featured() : false
        );

        return movieRepository.save(movie);
    }

    // Get all movies
    public List<Movie> getAllMovies() {
        return movieRepository.findAll();
    }

    // Get movie by ID
    public Movie getMovieById(Long id) {
        return movieRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Movie not found with ID: " + id
                        ));
    }

    // Update movie
    public Movie updateMovie(Long id, MovieRequest request) {
        Movie movie = getMovieById(id);

        movie.setTitle(request.title());
        movie.setDescription(request.description());
        movie.setGenre(request.genre());
        movie.setDurationMinutes(request.durationMinutes());
        movie.setLanguage(request.language());
        movie.setReleaseDate(request.releaseDate());

        movie.setPosterUrl(request.posterUrl());
        movie.setBackdropUrl(request.backdropUrl());
        movie.setRating(request.rating());
        movie.setFeatured(
                request.featured() != null ? request.featured() : false
        );

        return movieRepository.save(movie);
    }

    // Delete movie
    public void deleteMovie(Long id) {
        Movie movie = getMovieById(id);
        movieRepository.delete(movie);
    }
}
