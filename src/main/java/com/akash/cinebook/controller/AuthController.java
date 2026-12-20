
package com.akash.cinebook.controller;

import com.akash.cinebook.dto.RegisterRequest;
import com.akash.cinebook.dto.LoginRequest;
import com.akash.cinebook.dto.AuthResponse;
import com.akash.cinebook.dto.VerifyOtpRequest;
import com.akash.cinebook.dto.ResendOtpRequest;
import com.akash.cinebook.service.AuthService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public String register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/verify-email")
    public String verifyEmail(
            @Valid @RequestBody VerifyOtpRequest request) {

        return authService.verifyEmail(
                request.email(),
                request.otp()
        );
    }

    @PostMapping("/resend-otp")
    public String resendOtp(
            @Valid @RequestBody ResendOtpRequest request) {

        return authService.resendOtp(request.email());
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }
}
