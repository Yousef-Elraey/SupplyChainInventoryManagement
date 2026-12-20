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

/**
 * Reads the "Authorization: Bearer &lt;token&gt;" header. A valid token logs the user in for this one request only
 * (nothing is stored on the server). A missing or bad token is not rejected here: the request simply stays anonymous,
 * and Spring Security answers 401 if the endpoint needs a login.
 *
 * Not a @Component on purpose: it is created in SecurityConfig, so Spring Boot does not register it a second time.
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    /** Request attribute that tells {@link SecurityErrorHandler} why the token was refused. */
    public static final String ERROR_ATTRIBUTE = "scim.jwt.error";

    private static final String BEARER = "Bearer ";

    private final JwtService jwtService;

    public JwtAuthenticationFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith(BEARER)) {
            try {
                Claims claims = jwtService.parse(header.substring(BEARER.length()).trim());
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
        chain.doFilter(request, response);
    }
}
