package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.service.ConviteService;
import com.musicMakers.Projeto.service.PublicoService;
import com.musicMakers.Projeto.service.VagaService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.HtmlUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.stream.Collectors;
import java.util.stream.Stream;

// O WhatsApp e o Google leem o título no HTML, sem rodar o site. Por isso as páginas de compartilhar já saem com ele.
@RestController
@RequiredArgsConstructor
public class PaginaController {

    private record Resumo(String titulo, String texto, String foto) {
    }

    private final PublicoService publicoService;
    private final VagaService vagaService;
    private final ConviteService conviteService;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    // Sem isto o Spring responde a página inicial dizendo que ela está em inglês
    @GetMapping("/")
    public ResponseEntity<Resource> inicio() {
        return ResponseEntity.ok().contentType(new MediaType(MediaType.TEXT_HTML, StandardCharsets.UTF_8)).cacheControl(CacheControl.noCache()).body(new ClassPathResource("static/index.html"));
    }

    @GetMapping("/sobre")
    public ResponseEntity<String> sobre() throws IOException {
        return pagina(() -> new Resumo("Sobre", "Quem faz o Music Makers e como um projeto do curso técnico virou um app para bandas", null));
    }

    @GetMapping("/cadastro")
    public ResponseEntity<String> cadastro() throws IOException {
        return pagina(() -> new Resumo("Crie sua conta", "Crie sua conta grátis para organizar a banda ou achar uma que precisa de músico", null));
    }

    @GetMapping("/termos")
    public ResponseEntity<String> termos() throws IOException {
        return pagina(() -> new Resumo("Termos de uso", "O que você pode e não pode fazer no Music Makers, em poucas linhas", null));
    }

    @GetMapping("/privacidade")
    public ResponseEntity<String> privacidade() throws IOException {
        return pagina(() -> new Resumo("Política de privacidade", "O que o Music Makers guarda sobre você, para quê, e como baixar ou apagar tudo", null));
    }

    @GetMapping("/m/{username:[^.]+}")
    public ResponseEntity<String> musico(@PathVariable String username) throws IOException {
        return pagina(() -> {
            var p = publicoService.musico(username);
            return new Resumo(p.nome(), juntar(String.join(", ", p.instrumentos()), p.cidade(), p.estado()), p.foto());
        });
    }

    @GetMapping("/b/{endereco:[^.]+}")
    public ResponseEntity<String> banda(@PathVariable String endereco) throws IOException {
        return pagina(() -> {
            var b = publicoService.banda(endereco);
            return new Resumo(b.nome(), juntar(b.generoMusical(), b.cidade(), b.estado()), b.foto());
        });
    }

    @GetMapping("/v/{id:\\d{1,18}}")
    public ResponseEntity<String> vaga(@PathVariable Long id) throws IOException {
        return pagina(() -> {
            var v = vagaService.buscar(id);
            return new Resumo(v.titulo() + " · " + v.banda().nome(), juntar(v.instrumento(), v.cidade(), v.estado()), null);
        });
    }

    @GetMapping("/c/{token:[\\w-]{20,64}}")
    public ResponseEntity<String> convite(@PathVariable String token) throws IOException {
        return pagina(() -> {
            var c = conviteService.abrirLink(token);
            return new Resumo(c.banda() + " convidou você para a banda", juntar(c.generoMusical(), c.cidade(), c.estado()), c.foto());
        }, false);
    }

    private ResponseEntity<String> pagina(Supplier<Resumo> busca) throws IOException {
        return pagina(busca, true);
    }

    private ResponseEntity<String> pagina(Supplier<Resumo> busca, boolean indexa) throws IOException {
        String html = new ClassPathResource("static/index.html").getContentAsString(StandardCharsets.UTF_8);
        int status = 200;
        try {
            Resumo resumo = busca.get();
            html = html.replaceFirst("<title>.*</title>", Matcher.quoteReplacement("<title>" + seguro(resumo.titulo()) + " | Music Makers</title>"));
            html = troca(html, "og:title", resumo.titulo());
            html = troca(html, "description", resumo.texto());
            html = troca(html, "og:description", resumo.texto());
            if (resumo.foto() != null) {
                html = troca(html, "og:image", frontendUrl + "/api/publico/fotos/" + resumo.foto() + ".jpg");
                html = troca(html, "og:image:width", "512");
                html = troca(html, "og:image:height", "512");
                html = troca(html, "twitter:card", "summary");
            }
        } catch (ApiException e) {
            status = 404;
        }
        return ResponseEntity.status(status).contentType(new MediaType(MediaType.TEXT_HTML, StandardCharsets.UTF_8))
                .cacheControl(CacheControl.noCache().cachePrivate()).header("X-Robots-Tag", indexa ? "all" : "noindex").body(html);
    }

    private static String troca(String html, String nome, String valor) {
        return html.replaceFirst("(=\"" + nome + "\" content=\")[^\"]*", "$1" + Matcher.quoteReplacement(seguro(valor)));
    }

    private static String seguro(String texto) {
        return HtmlUtils.htmlEscape(texto, "UTF-8");
    }

    private static String juntar(String... partes) {
        return Stream.of(partes).filter(p -> p != null && !p.isBlank()).collect(Collectors.joining(" · "));
    }
}
