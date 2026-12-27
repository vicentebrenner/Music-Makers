package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.GoogleLogin;
import com.musicMakers.Projeto.security.TokenAleatorio;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
public class AdminService {

    public static final Duration VALIDADE = Duration.ofHours(8);

    public enum Acao { ENTROU, SAIU, RECUSADO }

    public record Registro(long id, String email, Acao acao, Instant criadoEm) {
    }

    private final JdbcTemplate banco;
    private final GoogleLogin google;
    private final List<String> emails;

    public AdminService(JdbcTemplate banco, GoogleLogin google, @Value("${admin.emails}") List<String> emails) {
        this.banco = banco;
        this.google = google;
        this.emails = emails.stream().map(e -> e.trim().toLowerCase()).toList();
    }

    public String entrar(String credencial) {
        String email = google.verificar(credencial).email().toLowerCase();
        if (!emails.contains(email)) {
            registrar(null, Acao.RECUSADO);
            throw ApiException.acessoNegado("Esta conta não tem acesso.");
        }
        String token = TokenAleatorio.novo();
        banco.update("DELETE FROM admin_sessao WHERE expira_em < now()");
        banco.update("INSERT INTO admin_sessao (token_hash, email, expira_em) VALUES (?, ?, now() + make_interval(secs => ?))",
                TokenAleatorio.hash(token), email, VALIDADE.toSeconds());
        registrar(email, Acao.ENTROU);
        return token;
    }

    // Confere a lista a cada pedido: quem sai dela perde o acesso na hora.
    public Optional<String> ler(String token) {
        return banco.queryForList("SELECT email FROM admin_sessao WHERE token_hash = ? AND expira_em > now()", String.class, TokenAleatorio.hash(token))
                .stream().filter(emails::contains).findFirst();
    }

    public void sair(String token) {
        ler(token).ifPresent(email -> registrar(email, Acao.SAIU));
        banco.update("DELETE FROM admin_sessao WHERE token_hash = ?", TokenAleatorio.hash(token));
    }

    public List<Registro> registros() {
        return banco.query("SELECT id, email, acao, criado_em FROM admin_registro ORDER BY id DESC LIMIT 100",
                (r, i) -> new Registro(r.getLong("id"), r.getString("email"), Acao.valueOf(r.getString("acao")), r.getTimestamp("criado_em").toInstant()));
    }

    private void registrar(String email, Acao acao) {
        banco.update("INSERT INTO admin_registro (email, acao) VALUES (?, ?)", email, acao.name());
    }
}
