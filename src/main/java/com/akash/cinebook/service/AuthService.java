
package com.akash.cinebook.service;

import com.akash.cinebook.config.JwtService;
import com.akash.cinebook.dto.AuthResponse;
import com.akash.cinebook.dto.LoginRequest;
import com.akash.cinebook.dto.RegisterRequest;
import com.akash.cinebook.entity.User;
import com.akash.cinebook.enums.UserRole;
import com.akash.cinebook.repository.UserRepository;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final OtpService otpService;
    private final EmailService emailService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            OtpService otpService,
            EmailService emailService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.otpService = otpService;
        this.emailService = emailService;
    }

    public String register(RegisterRequest request) {

        if (userRepository.existsByEmail(request.email())) {
            throw new IllegalArgumentException(
                    "Email is already registered"
            );
        }

        User user = new User();

        user.setName(request.name());
        user.setEmail(request.email());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(UserRole.CUSTOMER);
        user.setEmailVerified(false);

        userRepository.save(user);

        String otp = otpService.generateOtp(user.getEmail());

        emailService.sendVerificationOtp(user.getEmail(), otp);

        return "Verification OTP sent to your email. Please verify your account.";
    }

    public String verifyEmail(String email, String otp) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Invalid email or OTP"
                        )
                );

        if (user.isEmailVerified()) {
            return "Email is already verified";
        }

        otpService.verifyOtp(email, otp);

        user.setEmailVerified(true);
        userRepository.save(user);

        return "Email verified successfully. You can now log in.";
    }

    public AuthResponse login(LoginRequest request) {

        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                request.email(),
                                request.password()
                        )
                );

        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found")
                );

        String token = jwtService.generateToken(user);

        return new AuthResponse(
                token,
                "Bearer",
                user.getEmail(),
                user.getName(),
                user.getRole().name()
        );
    }

    public String resendOtp(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Unable to process OTP request"
                        )
                );

        if (user.isEmailVerified()) {
            throw new IllegalStateException(
                    "This email is already verified"
            );
        }

        String otp = otpService.generateOtp(email);

        emailService.sendVerificationOtp(email, otp);

        return "A new verification OTP has been sent to your email.";
    }
}
