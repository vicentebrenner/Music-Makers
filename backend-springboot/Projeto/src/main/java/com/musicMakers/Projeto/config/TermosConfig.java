package com.musicMakers.Projeto.config;

import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.AutorizacaoService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// Sem aceitar os termos dá para ver, sair, denunciar e excluir a conta, mas não publicar nem mudar nada.
@Configuration
@RequiredArgsConstructor
public class TermosConfig implements WebMvcConfigurer {

    private final AutorizacaoService autorizacao;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                boolean excluindo = "DELETE".equals(request.getMethod()) && request.getRequestURI().startsWith("/api/usuarios/");
                if (!"GET".equals(request.getMethod()) && !excluindo && autorizacao.usuarioOpcional().filter(u -> !u.aceitouTermos()).isPresent()) {
                    throw ApiException.acessoNegado("Aceite os termos de uso para continuar. Se eles não apareceram, recarregue a página.");
                }
                return true;
            }
        }).addPathPatterns("/api/**").excludePathPatterns("/api/erros", "/api/denuncias", "/api/sessao/**", "/api/conta/**");
    }
}
