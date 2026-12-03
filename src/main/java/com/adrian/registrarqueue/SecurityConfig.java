package com.adrian.registrarqueue;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(
                    "/",
                    "/index.html",
                    "/style.css",
                    "/student.js",
                    "/login.html",
                    "/login.js",
                    "/api/csrf",
                    "/error",
                    "/images/**"
                ).permitAll()

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/queue/now-serving"
                ).permitAll()

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/queue"
                ).permitAll()

                .anyRequest().hasRole("ADMIN")
            )

            .formLogin(form -> form
                .loginPage("/login.html")
                .loginProcessingUrl("/login")
                .failureUrl("/login.html?error")
                .defaultSuccessUrl("/admin.html", true)
                .permitAll()
            )
            .logout(logout -> logout
                .logoutSuccessUrl("/")
            );

        return http.build();
    }
}