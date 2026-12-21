package com.musicMakers.Projeto.config;

import com.musicMakers.Projeto.domain.dto.ErroResponse;
import com.musicMakers.Projeto.exception.Tradutor;
import jakarta.servlet.DispatcherType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.CrossOriginOpenerPolicyHeaderWriter.CrossOriginOpenerPolicy;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Configuration
public class SecurityConfig {

    private static final String[] PUBLICAS = {"/api/auth/login", "/api/auth/register", "/api/auth/google",
            "/api/auth/forgot-password", "/api/auth/reset-password",
            "/api/sessao", "/api/sessao/google", "/api/conta", "/api/conta/verificacao", "/api/conta/verificacao/reenviar",
            "/api/conta/senha/esqueci", "/api/conta/senha/redefinir"};
    // Só o próprio site, o botão de login do Google e os vídeos do YouTube.
    private static final String CSP = String.join("; ",
            "default-src 'self'", "script-src 'self' https://accounts.google.com/gsi/client",
            "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
            "connect-src 'self' https://accounts.google.com/gsi/ %s", "frame-src https://accounts.google.com/gsi/ https://www.youtube-nocookie.com",
            "img-src 'self' data: blob: https://i.ytimg.com", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'");

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, AutenticacaoFilter autenticacao, ObjectMapper json,
                                                   Tradutor tradutor, @Value("${s3.url}") String armazenamento) throws Exception {
        return http
                .cors(Customizer.withDefaults())
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.POST, PUBLICAS).permitAll()
                        .requestMatchers("/api/sessao").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/calendario/*.ics", "/api/publico/**").permitAll()
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll())
                .headers(h -> h
                        .contentSecurityPolicy(csp -> csp.policyDirectives(CSP.formatted(armazenamento.replaceFirst("(?<=[^/])/(?=[^/]).*", ""))))
                        .referrerPolicy(r -> r.policy(ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .crossOriginOpenerPolicy(c -> c.policy(CrossOriginOpenerPolicy.SAME_ORIGIN_ALLOW_POPUPS)))
                .exceptionHandling(e -> e.authenticationEntryPoint((request, response, erro) -> {
                    response.setStatus(401);
                    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                    json.writeValue(response.getWriter(), new ErroResponse(401,
                            tradutor.traduzir("Sua sessão expirou. Faça login novamente.", request.getLocale())));
                }))
                .addFilterBefore(autenticacao, UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(@Value("${cors.allowed-origins}") List<String> origens) {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(origens);
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        var fonte = new UrlBasedCorsConfigurationSource();
        fonte.registerCorsConfiguration("/api/**", cors);
        return fonte;
    }
}
