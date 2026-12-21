package com.musicMakers.Projeto.config;

import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.CookieSessao;
import com.musicMakers.Projeto.service.SessaoService;
import com.musicMakers.Projeto.service.TokenService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class AutenticacaoFilter extends OncePerRequestFilter {

    private static final String PREFIXO = "Bearer ";
    private static final Set<String> LEITURA = Set.of("GET", "HEAD", "OPTIONS");

    private final TokenService tokenService;
    private final UsuarioRepository usuarioRepository;
    private final SessaoService sessaoService;
    private final CookieSessao cookie;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        usuario(request, response).ifPresent(usuario -> SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(usuario, null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + usuario.getTipoUsuario())))));
        chain.doFilter(request, response);
    }

    private Optional<Usuario> usuario(HttpServletRequest request, HttpServletResponse response) {
        // Site antigo. Sai na fase 5, junto com /api/auth.
        String cabecalho = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (cabecalho != null && cabecalho.startsWith(PREFIXO)) {
            return tokenService.lerUsuarioId(cabecalho.substring(PREFIXO.length())).flatMap(usuarioRepository::findById);
        }
        if (veioDeOutroSite(request)) return Optional.empty();
        return cookie.ler(request).flatMap(token -> sessaoService.ler(token).map(sessao -> {
            if (sessaoService.renovar(sessao)) cookie.gravar(response, token);
            return sessao.getUsuario();
        }));
    }

    // Reforço do SameSite: um subdomínio vizinho conta como mesmo site, mas não como mesma origem.
    private boolean veioDeOutroSite(HttpServletRequest request) {
        String origem = request.getHeader("Sec-Fetch-Site");
        return !LEITURA.contains(request.getMethod()) && origem != null && !origem.equals("same-origin");
    }
}
