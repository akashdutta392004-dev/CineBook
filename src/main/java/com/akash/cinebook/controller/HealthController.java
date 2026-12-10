package com.akash.cinebook.controller;

import com.akash.cinebook.dto.HealthResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    @GetMapping("/api/v1/health")
    public HealthResponse healthCheck() {

        return new HealthResponse(
                "UP",
                "CineBook",
                "Backend is running successfully"
        );
    }
}