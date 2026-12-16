package com.akash.cinebook.controller;

import com.akash.cinebook.dto.ScreenRequest;
import com.akash.cinebook.entity.Screen;
import com.akash.cinebook.service.ScreenService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/screens")
public class ScreenController {

    private final ScreenService screenService;

    public ScreenController(ScreenService screenService) {
        this.screenService = screenService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Screen addScreen(
            @Valid @RequestBody ScreenRequest request) {
        return screenService.addScreen(request);
    }

    @GetMapping
    public List<Screen> getAllScreens() {
        return screenService.getAllScreens();
    }

    @GetMapping("/{id}")
    public Screen getScreenById(@PathVariable Long id) {
        return screenService.getScreenById(id);
    }

    @GetMapping("/theatre/{theatreId}")
    public List<Screen> getScreensByTheatre(
            @PathVariable Long theatreId) {
        return screenService.getScreensByTheatre(theatreId);
    }

    @PutMapping("/{id}")
    public Screen updateScreen(
            @PathVariable Long id,
            @Valid @RequestBody ScreenRequest request) {
        return screenService.updateScreen(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteScreen(@PathVariable Long id) {
        screenService.deleteScreen(id);
    }
}