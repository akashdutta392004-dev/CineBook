package com.akash.cinebook.config;

import com.akash.cinebook.dto.*;
import com.akash.cinebook.entity.*;
import com.akash.cinebook.service.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;

@Component
@Profile("demo-seed")
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log =
            LoggerFactory.getLogger(DemoDataSeeder.class);

    private static final ZoneId KOLKATA =
            ZoneId.of("Asia/Kolkata");

    private static final int TARGET_MOVIES = 20;
    private static final int TARGET_SCREENS_PER_THEATRE = 3;
    private static final int DAYS_AHEAD = 60;

    private final MovieService movieService;
    private final TheatreService theatreService;
    private final ScreenService screenService;
    private final SeatService seatService;
    private final ShowService showService;

    public DemoDataSeeder(
            MovieService movieService,
            TheatreService theatreService,
            ScreenService screenService,
            SeatService seatService,
            ShowService showService
    ) {
        this.movieService = movieService;
        this.theatreService = theatreService;
        this.screenService = screenService;
        this.seatService = seatService;
        this.showService = showService;
    }

    @Override
    public void run(String... args) {

        log.info("========== CINEBOOK DEMO SEED STARTED ==========");

        List<Movie> movies = seedMovies();
        List<Theatre> theatres = seedTheatres();
        List<Screen> screens = seedScreensAndSeats(theatres);

        int createdShows = seedShows(movies, screens);

        log.info("========== CINEBOOK DEMO SEED COMPLETED ==========");
        log.info("Movies available: {}", movieService.getAllMovies().size());
        log.info("Theatres available: {}", theatreService.getAllTheatres().size());
        log.info("Screens processed: {}", screens.size());
        log.info("New shows created: {}", createdShows);
    }

    private List<Movie> seedMovies() {

        List<MovieSeed> catalogue = List.of(
                new MovieSeed("Interstellar",
                        "A team of explorers travels beyond this galaxy to discover a future for humanity.",
                        "Sci-Fi", 169, "English", 2014, 8.7,
                        "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg"),

                new MovieSeed("Inception",
                        "A skilled thief enters dreams to perform an ambitious heist.",
                        "Sci-Fi", 148, "English", 2010, 8.8,
                        "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg"),

                new MovieSeed("The Dark Knight",
                        "Batman faces a criminal mastermind who brings chaos to Gotham.",
                        "Action", 152, "English", 2008, 9.0,
                        "/qJ2tW6WMUDux911r6m7haRef0WH.jpg"),

                new MovieSeed("Dune: Part Two",
                        "Paul Atreides unites with the Fremen while seeking revenge.",
                        "Sci-Fi", 166, "English", 2024, 8.5,
                        "/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg"),

                new MovieSeed("Oppenheimer",
                        "The story of the scientist who led the development of the atomic bomb.",
                        "Drama", 180, "English", 2023, 8.3,
                        "/ptpr0kGAckfQkJeJIt8st5dglvd.jpg"),

                new MovieSeed("Spider-Man: No Way Home",
                        "Peter Parker faces consequences after his identity is revealed.",
                        "Action", 148, "English", 2021, 8.2,
                        "/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg"),

                new MovieSeed("Avengers: Endgame",
                        "The Avengers assemble for one final stand against Thanos.",
                        "Action", 181, "English", 2019, 8.4,
                        "/or06FN3Dka5tukK1e9sl16pB3iy.jpg"),

                new MovieSeed("Avatar: The Way of Water",
                        "The Sully family explores the oceans of Pandora.",
                        "Adventure", 192, "English", 2022, 7.6,
                        "/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg"),

                new MovieSeed("Top Gun: Maverick",
                        "A legendary pilot trains a new generation for a dangerous mission.",
                        "Action", 130, "English", 2022, 8.2,
                        "/62HCnUTziyWcpDaBO2i1DX17ljH.jpg"),

                new MovieSeed("Joker",
                        "A troubled comedian descends into a life of crime in Gotham.",
                        "Drama", 122, "English", 2019, 8.1,
                        "/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg"),

                new MovieSeed("Dune",
                        "A young nobleman travels to a dangerous desert planet.",
                        "Sci-Fi", 155, "English", 2021, 8.0,
                        "/d5NXSklXo0qyIYkgV94XAgMIckC.jpg"),

                new MovieSeed("The Batman",
                        "A young Batman investigates corruption and a series of crimes.",
                        "Crime", 176, "English", 2022, 7.8,
                        "/74xTEgt7R36Fpooo50r9T25onhq.jpg"),

                new MovieSeed("Everything Everywhere All at Once",
                        "An ordinary woman discovers connections across multiple universes.",
                        "Sci-Fi", 140, "English", 2022, 7.8,
                        "/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg"),

                new MovieSeed("Barbie",
                        "Barbie discovers the real world beyond Barbieland.",
                        "Comedy", 114, "English", 2023, 6.9,
                        "/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg"),

                new MovieSeed("John Wick: Chapter 4",
                        "John Wick fights to earn his freedom from the High Table.",
                        "Action", 169, "English", 2023, 7.6,
                        "/vZloFAK7NmvMGKE7VkF5UHaz0I.jpg"),

                new MovieSeed("The Matrix",
                        "A computer programmer discovers the truth about his reality.",
                        "Sci-Fi", 136, "English", 1999, 8.7,
                        "/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg"),

                new MovieSeed("Parasite",
                        "Two families become entangled in an unexpected relationship.",
                        "Thriller", 132, "Korean", 2019, 8.5,
                        "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg"),

                new MovieSeed("Your Name",
                        "Two teenagers mysteriously begin exchanging their lives.",
                        "Animation", 106, "Japanese", 2016, 8.4,
                        "/q719jXXEzOoYaps6babgKnONX.jpg"),

                new MovieSeed("Coco",
                        "A young musician journeys into the Land of the Dead.",
                        "Animation", 105, "English", 2017, 8.4,
                        "/gGEsBPAijhVUFoiNpgZXqRVWJt2.jpg"),

                new MovieSeed("The Shawshank Redemption",
                        "Two prisoners build an unlikely friendship over many years.",
                        "Drama", 142, "English", 1994, 9.3,
                        "/9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg")
        );

        List<Movie> movies = new ArrayList<>(movieService.getAllMovies());

        Set<String> existingTitles = new HashSet<>();
        for (Movie movie : movies) {
            existingTitles.add(normalize(movie.getTitle()));
        }

        for (MovieSeed seed : catalogue) {

            if (movies.size() >= TARGET_MOVIES) {
                break;
            }

            if (!existingTitles.add(normalize(seed.title()))) {
                continue;
            }

            MovieRequest request = new MovieRequest(
                    seed.title(),
                    seed.description(),
                    seed.genre(),
                    seed.duration(),
                    seed.language(),
                    LocalDate.of(seed.releaseYear(), 1, 1),
                    "https://image.tmdb.org/t/p/w500" + seed.posterPath(),
                    "https://image.tmdb.org/t/p/original" + seed.posterPath(),
                    seed.rating(),
                    movies.size() < 5
            );

            movies.add(movieService.addMovie(request));
            log.info("Added movie: {}", seed.title());
        }

        if (movies.size() < TARGET_MOVIES) {
            log.warn("Catalogue exhausted. Only {} movies available.", movies.size());
        }

        return movies;
    }

    private List<Theatre> seedTheatres() {

        List<TheatreSeed> catalogue = List.of(
                new TheatreSeed(
                        "South City",
                        "INOX South City",
                        "Kolkata",
                        "375 Prince Anwar Shah Road, Kolkata, West Bengal"
                ),
                new TheatreSeed(
                        "Mani Square",
                        "PVR Mani Square",
                        "Kolkata",
                        "164/1 Maniktala Main Road, Kolkata, West Bengal"
                ),
                new TheatreSeed(
                        "Acropolis",
                        "Cinépolis Acropolis",
                        "Kolkata",
                        "1858/1 Rajdanga Main Road, Kolkata, West Bengal"
                )
        );

        List<Theatre> existing = new ArrayList<>(
                theatreService.getAllTheatres()
        );

        List<Theatre> targetTheatres = new ArrayList<>();

        for (TheatreSeed seed : catalogue) {

            Theatre matched = existing.stream()
                    .filter(theatre ->
                            normalize(theatre.getName()).contains(
                                    normalize(seed.matchKey())
                            )
                    )
                    .findFirst()
                    .orElse(null);

            if (matched != null) {
                targetTheatres.add(matched);
                continue;
            }

            Theatre created = theatreService.addTheatre(
                    new TheatreRequest(
                            seed.name(),
                            seed.city(),
                            seed.address()
                    )
            );

            existing.add(created);
            targetTheatres.add(created);

            log.info("Added theatre: {}", seed.name());
        }

        return targetTheatres;
    }
    private List<Screen> seedScreensAndSeats(List<Theatre> theatres) {

        List<Screen> allScreens = new ArrayList<>();

        for (Theatre theatre : theatres) {

            List<Screen> screens = new ArrayList<>(
                    screenService.getScreensByTheatre(theatre.getId())
            );

            int nextScreenNumber = 1;

            while (screens.size() < TARGET_SCREENS_PER_THEATRE) {

                String screenName = "Screen " + nextScreenNumber++;

                boolean nameExists = screens.stream().anyMatch(screen ->
                        normalize(screen.getName()).equals(
                                normalize(screenName)
                        )
                );

                if (nameExists) {
                    continue;
                }

                Screen screen = screenService.addScreen(
                        new ScreenRequest(
                                screenName,
                                80,
                                theatre.getId()
                        )
                );

                screens.add(screen);
                log.info("Added {} at {}", screenName, theatre.getName());
            }

            for (Screen screen : screens) {

                List<Seat> seats = seatService.getSeatsByScreen(screen.getId());

                if (seats.isEmpty()) {

                    int[] layout = findSeatLayout(screen.getTotalSeats());

                    if (layout == null) {
                        log.warn(
                                "Cannot generate seat layout for screen {} with capacity {}",
                                screen.getName(),
                                screen.getTotalSeats()
                        );
                        continue;
                    }

                    seatService.generateSeats(
                            screen.getId(),
                            new SeatGenerationRequest(layout[0], layout[1])
                    );

                    log.info(
                            "Generated {} seats for {}",
                            screen.getTotalSeats(),
                            screen.getName()
                    );
                }
            }

            allScreens.addAll(screens);
        }

        return allScreens;
    }

    private int seedShows(List<Movie> movies, List<Screen> screens) {

        if (movies.isEmpty()) {
            log.warn("No movies available. Show scheduling skipped.");
            return 0;
        }

        List<Show> existingShows = new ArrayList<>(
                showService.getAllShows()
        );

        LocalDate today = LocalDate.now(KOLKATA);
        LocalDateTime now = LocalDateTime.now(KOLKATA);

        int[] showHours = {10, 14, 18};
        BigDecimal[] prices = {
                new BigDecimal("180.00"),
                new BigDecimal("220.00"),
                new BigDecimal("250.00")
        };

        int created = 0;
        int movieIndex = 0;

        for (Screen screen : screens) {

            if (seatService.getSeatsByScreen(screen.getId()).isEmpty()) {
                log.warn("Skipping {} because it has no seats.", screen.getName());
                continue;
            }

            for (int day = 0; day < DAYS_AHEAD; day++) {

                LocalDate date = today.plusDays(day);

                for (int slot = 0; slot < showHours.length; slot++) {

                    LocalDateTime start = date.atTime(showHours[slot], 0);

                    if (!start.isAfter(now.plusMinutes(15))) {
                        continue;
                    }

                    Movie movie = movies.get(movieIndex++ % movies.size());

                    LocalDateTime end = start.plusMinutes(
                            movie.getDurationMinutes() + 15L
                    );

                    Long screenId = screen.getId();

                    boolean overlaps = existingShows.stream().anyMatch(show ->
                            Objects.equals(show.getScreen().getId(), screenId)
                                    && show.getStartTime().isBefore(end)
                                    && show.getEndTime().isAfter(start)
                    );

                    if (overlaps) {
                        continue;
                    }

                    ShowRequest request = new ShowRequest(
                            movie.getId(),
                            screenId,
                            start,
                            end,
                            prices[slot]
                    );

                    Show savedShow = showService.createShow(request);
                    existingShows.add(savedShow);
                    created++;
                }
            }
        }

        return created;
    }

    private int[] findSeatLayout(int totalSeats) {

        int bestRows = 0;
        int bestColumns = 0;
        int bestDifference = Integer.MAX_VALUE;

        for (int rows = 1; rows <= 26; rows++) {

            if (totalSeats % rows != 0) {
                continue;
            }

            int columns = totalSeats / rows;

            if (columns < 1 || columns > 50) {
                continue;
            }

            int difference = Math.abs(rows - columns);

            if (difference < bestDifference) {
                bestDifference = difference;
                bestRows = rows;
                bestColumns = columns;
            }
        }

        return bestRows == 0
                ? null
                : new int[]{bestRows, bestColumns};
    }

    private String normalize(String value) {
        return value == null
                ? ""
                : value.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    private record MovieSeed(
            String title,
            String description,
            String genre,
            int duration,
            String language,
            int releaseYear,
            double rating,
            String posterPath
    ) {}

    private record TheatreSeed(
            String matchKey,
            String name,
            String city,
            String address
    ) {}
}
