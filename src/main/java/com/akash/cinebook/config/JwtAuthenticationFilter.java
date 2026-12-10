
package com.akash.cinebook.config;

import com.akash.cinebook.service.CustomUserDetailsService;
import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService) {

        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        System.out.println(
                "REQUEST: " + request.getMethod() +
                        " " + request.getRequestURI()
        );

        final String authHeader = request.getHeader("Authorization");

        // No token: continue without authentication
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            System.out.println("JWT: No Bearer token found");

            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try {
            // Extract email from JWT
            String email = jwtService.extractEmail(token);

            System.out.println("JWT email: " + email);

            if (email != null &&
                    SecurityContextHolder.getContext().getAuthentication() == null) {

                // Load user from database
                UserDetails userDetails =
                        userDetailsService.loadUserByUsername(email);

                // Validate JWT
                boolean valid = jwtService.isTokenValid(
                        token,
                        userDetails.getUsername()
                );

                System.out.println("JWT valid: " + valid);

                if (valid) {

                    // Create authenticated user
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails,
                                    null,
                                    userDetails.getAuthorities()
                            );

                    authentication.setDetails(
                            new WebAuthenticationDetailsSource()
                                    .buildDetails(request)
                    );

                    // Store authentication
                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);

                    // Safe debugging: use the local authentication object
                    System.out.println(
                            "Authenticated authorities: " +
                                    authentication.getAuthorities()
                    );
                }
            }

        } catch (JwtException | IllegalArgumentException exception) {

            System.out.println(
                    "JWT validation failed: " + exception.getMessage()
            );

            SecurityContextHolder.clearContext();

        } catch (UsernameNotFoundException exception) {

            System.out.println(
                    "JWT user not found: " + exception.getMessage()
            );

            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }
}
