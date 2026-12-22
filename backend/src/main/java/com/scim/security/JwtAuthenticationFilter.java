package com.scim.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.function.Predicate;

/**
 * Reads the "Authorization: Bearer &lt;token&gt;" header. A valid token logs the user in for this one request only
 * (nothing is stored on the server). A missing or bad token is not rejected here: the request simply stays anonymous,
 * and Spring Security answers 401 if the endpoint needs a login.
 *
 * Not a @Component on purpose: it is created in SecurityConfig, so Spring Boot does not register it a second time.
 *
 * A token is only valid while its account still exists: after an admin deletes a user, that user's token is refused
 * at once instead of working until it expires. This costs one indexed lookup by username per request.
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    /** Request attribute that tells {@link SecurityErrorHandler} why the token was refused. */
    public static final String ERROR_ATTRIBUTE = "scim.jwt.error";

    private static final String BEARER = "Bearer ";

    private final JwtService jwtService;
    private final Predicate<String> accountExists;

    public JwtAuthenticationFilter(JwtService jwtService, Predicate<String> accountExists) {
        this.jwtService = jwtService;
        this.accountExists = accountExists;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith(BEARER)) {
            authenticate(request, header.substring(BEARER.length()).trim());
        }
        chain.doFilter(request, response); // always exactly once, and outside the try/catch below
    }

    private void authenticate(HttpServletRequest request, String token) {
        try {
            Claims claims = jwtService.parse(token);
            if (!accountExists.test(claims.getSubject())) {
                request.setAttribute(ERROR_ATTRIBUTE, "This account no longer exists");
                return;
            }
            String role = claims.get(JwtService.ROLE_CLAIM, String.class);
            List<SimpleGrantedAuthority> authorities =
                    role == null ? List.of() : List.of(new SimpleGrantedAuthority("ROLE_" + role));

            var authentication = new UsernamePasswordAuthenticationToken(claims.getSubject(), null, authorities);
            authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (ExpiredJwtException e) {
            request.setAttribute(ERROR_ATTRIBUTE, "Your session has expired, please log in again");
        } catch (JwtException | IllegalArgumentException e) {
            request.setAttribute(ERROR_ATTRIBUTE, "Invalid login token, please log in again");
        }
    }
}
