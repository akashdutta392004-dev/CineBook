
package com.akash.cinebook.service;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;

@Service
public class OtpService {

    private static final Duration OTP_EXPIRY = Duration.ofMinutes(5);
    private static final Duration RESEND_COOLDOWN = Duration.ofSeconds(60);
    private static final Duration ATTEMPT_WINDOW = Duration.ofMinutes(5);
    private static final int MAX_ATTEMPTS = 5;

    private final StringRedisTemplate redisTemplate;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();

    public OtpService(
            StringRedisTemplate redisTemplate,
            PasswordEncoder passwordEncoder) {
        this.redisTemplate = redisTemplate;
        this.passwordEncoder = passwordEncoder;
    }

    public String generateOtp(String email) {

        String cooldownKey = "otp:cooldown:" + email;

        Boolean coolingDown = redisTemplate.hasKey(cooldownKey);

        if (Boolean.TRUE.equals(coolingDown)) {
            throw new IllegalStateException(
                    "Please wait before requesting another OTP"
            );
        }

        int number = secureRandom.nextInt(1_000_000);
        String otp = String.format("%06d", number);

        String otpKey = "otp:code:" + email;
        String attemptsKey = "otp:attempts:" + email;

        String hashedOtp = passwordEncoder.encode(otp);

        redisTemplate.opsForValue().set(
                otpKey, hashedOtp, OTP_EXPIRY
        );

        redisTemplate.opsForValue().set(
                attemptsKey, "0", ATTEMPT_WINDOW
        );

        redisTemplate.opsForValue().set(
                cooldownKey, "1", RESEND_COOLDOWN
        );

        return otp;
    }

    public boolean verifyOtp(String email, String submittedOtp) {

        String otpKey = "otp:code:" + email;
        String attemptsKey = "otp:attempts:" + email;

        String storedHash = redisTemplate.opsForValue().get(otpKey);

        if (storedHash == null) {
            throw new IllegalArgumentException(
                    "OTP has expired or does not exist. Request a new one."
            );
        }

        String attemptsValue =
                redisTemplate.opsForValue().get(attemptsKey);

        int attempts = attemptsValue == null
                ? 0
                : Integer.parseInt(attemptsValue);

        if (attempts >= MAX_ATTEMPTS) {
            redisTemplate.delete(otpKey);
            throw new IllegalStateException(
                    "Too many incorrect attempts. Request a new OTP."
            );
        }

        if (!passwordEncoder.matches(submittedOtp, storedHash)) {

            long updatedAttempts = redisTemplate.opsForValue()
                    .increment(attemptsKey);

            if (updatedAttempts == 1) {
                redisTemplate.expire(attemptsKey, ATTEMPT_WINDOW);
            }

            if (updatedAttempts >= MAX_ATTEMPTS) {
                redisTemplate.delete(otpKey);
                throw new IllegalStateException(
                        "Too many incorrect attempts. Request a new OTP."
                );
            }

            throw new IllegalArgumentException(
                    "Incorrect OTP. Attempts remaining: "
                            + (MAX_ATTEMPTS - updatedAttempts)
            );
        }

        redisTemplate.delete(otpKey);
        redisTemplate.delete(attemptsKey);
        redisTemplate.delete("otp:cooldown:" + email);

        return true;
    }
}
