
package com.akash.cinebook.dto;

public record AuthResponse(
        String token,
        String tokenType,
        String email,
        String name,
        String role
) {}
