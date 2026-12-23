package com.scim.config;

import com.scim.security.JwtAuthenticationFilter;
import com.scim.repo.AppUserRepository;
import com.scim.security.JwtService;
import com.scim.security.SecurityErrorHandler;
import com.scim.security.TokenRevocationService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * Stateless JWT security.
 * <ul>
 *   <li>POST /api/login is public; every other /api/** call needs a valid "Authorization: Bearer ..." token.</li>
 *   <li>Which ROLE may call which endpoint is declared on the controller methods with @PreAuthorize.</li>
 *   <li>Everything outside /api (the built UI in static/, Swagger UI, the API docs) stays public.</li>
 * </ul>
 */
@Configuration
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {
    private final JwtService jwtService;
    private final SecurityErrorHandler securityErrorHandler;
    private final AppUserRepository users;
    private final TokenRevocationService revocations;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // CSRF protects cookie sessions. There are no cookies here: the token is sent in a header.
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults()) // uses the CorsConfigurationSource bean from CorsConfig
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint(securityErrorHandler)
                        .accessDeniedHandler(securityErrorHandler))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/login").permitAll()
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll())
                .addFilterBefore(new JwtAuthenticationFilter(jwtService, users::existsByUsername, revocations::isRevoked), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    /** Hashes new passwords with BCrypt (salted and slow, unlike the old plain SHA-256). */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
