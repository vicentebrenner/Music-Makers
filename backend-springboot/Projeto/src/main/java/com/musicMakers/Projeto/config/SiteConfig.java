package com.musicMakers.Projeto.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.EncodedResourceResolver;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;
import java.time.Duration;
import java.util.regex.Pattern;

// O site novo é empacotado junto (Dockerfile da raiz) e sai do mesmo endereço da API.
@Configuration
public class SiteConfig implements WebMvcConfigurer {

    private static final String PASTA = "classpath:/static/";
    // As rotas de web/src/main.tsx que o PaginaController não atende. O resto responde 404
    private static final Pattern PAGINAS = Pattern.compile("(?i)(sobre|termos|privacidade|cadastro|verificar|redefinir|entrar|esqueci|comeco|painel|repertorio"
            + "|caixa|negociacoes|banda|historico|membros|perfil|configuracoes|(agenda|vagas)(/[^/.]+)?)/?");

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // O nome desses arquivos muda a cada versão, então podem ficar guardados no navegador.
        registry.addResourceHandler("/assets/**").addResourceLocations(PASTA + "assets/")
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .resourceChain(true)
                // O Dockerfile já deixa a versão .gz pronta: compactar na hora é lento no plano grátis.
                .addResolver(new EncodedResourceResolver());
        registry.addResourceHandler("/**").addResourceLocations(PASTA)
                .setCacheControl(CacheControl.noCache())
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    // Endereços como /painel existem só no navegador: quem responde é o index.html.
                    @Override
                    protected Resource getResource(String caminho, Resource pasta) throws IOException {
                        // Quem serve a área de admin é só o endereço secreto dela.
                        Resource arquivo = caminho.equals("admin.html") ? null : super.getResource(caminho, pasta);
                        return arquivo == null && PAGINAS.matcher(caminho).matches() ? super.getResource("index.html", pasta) : arquivo;
                    }
                });
    }
}
