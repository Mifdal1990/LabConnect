package com.labconnect.labconnect.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;

@Configuration
public class SecurityConfig {

    // ============================================================
    // CONFIGURATION PRINCIPALE DE SPRING SECURITY
    // ============================================================

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource
    ) throws Exception {

        http
                // Activation CORS avec la configuration ci-dessous
                .cors(cors ->
                        cors.configurationSource(corsConfigurationSource)
                )

                // Désactivation CSRF
                .csrf(csrf -> csrf.disable())

                // Gestion des sessions HTTP
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.IF_REQUIRED
                        )
                )

                // Autorisations des requêtes
                .authorizeHttpRequests(auth -> auth

                        // Autoriser les requêtes préliminaires CORS
                        .requestMatchers(
                                HttpMethod.OPTIONS,
                                "/**"
                        ).permitAll()

                        // Les contrôleurs gèrent les autorisations métier
                        .requestMatchers("/api/**").permitAll()

                        .anyRequest().permitAll()
                )

                // Désactivation du formulaire Spring Security
                .formLogin(form -> form.disable())

                // Désactivation HTTP Basic
                .httpBasic(basic -> basic.disable());

        return http.build();
    }

    // ============================================================
    // CONFIGURATION CORS
    // ============================================================

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        // Origines autorisées : PC local et réseau Wi-Fi
        configuration.setAllowedOrigins(Arrays.asList(
                "https://localhost:4200",
                "https://127.0.0.1:4200",
                "https://192.168.100.45:4200"
        ));

        // Méthodes HTTP autorisées
        configuration.setAllowedMethods(Arrays.asList(
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "OPTIONS"
        ));

        // Autoriser les en-têtes HTTP
        configuration.setAllowedHeaders(
                Arrays.asList("*")
        );

        // Autoriser les cookies et les sessions HTTP
        configuration.setAllowCredentials(true);

        // En-têtes accessibles au frontend, notamment pour les PDF
        configuration.setExposedHeaders(Arrays.asList(
                "Content-Disposition",
                "Content-Type"
        ));

        // Durée de validité du contrôle CORS
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/**",
                configuration
        );

        return source;
    }
}