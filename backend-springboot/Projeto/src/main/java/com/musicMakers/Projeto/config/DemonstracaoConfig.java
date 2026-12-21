package com.musicMakers.Projeto.config;

import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.domain.entity.Usuario;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// Na demonstração dá para ver tudo, mas nada muda. Só entrar e sair.
@Configuration
@RequiredArgsConstructor
public class DemonstracaoConfig implements WebMvcConfigurer {

    private final AutorizacaoService autorizacao;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                boolean leitura = "GET".equals(request.getMethod()) || request.getRequestURI().startsWith("/api/sessao");
                if (!leitura && autorizacao.usuarioOpcional().filter(Usuario::isDemonstracao).isPresent()) {
                    throw ApiException.acessoNegado("Na demonstração dá só para olhar. Crie sua conta para usar de verdade.");
                }
                return true;
            }
        }).addPathPatterns("/api/**").excludePathPatterns("/api/erros");
    }
}
