package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.GoogleLogin;
import com.musicMakers.Projeto.security.TokenAleatorio;
import lombok.Getter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
public class AdminService {

    public static final Duration VALIDADE = Duration.ofHours(24);

    public enum Acao { ENTROU, SAIU, RECUSADO, SUSPENDEU, REATIVOU, ENCERROU_SESSOES, REENVIOU_CONFIRMACAO, TIROU_DO_AR, LIBEROU, AVISOU, ARQUIVOU_DENUNCIA, EXPORTOU }

    public record Registro(long id, String email, Acao acao, String alvo, Instant criadoEm) {
    }

    private final JdbcTemplate banco;
    private final GoogleLogin google;
    @Getter
    private final List<String> emails;
    @Getter
    private final String caminho;

    public AdminService(JdbcTemplate banco, GoogleLogin google, @Value("${admin.emails}") List<String> emails, @Value("${admin.caminho}") String caminho) {
        this.banco = banco;
        this.google = google;
        this.caminho = caminho;
        this.emails = emails.stream().map(e -> e.trim().toLowerCase()).toList();
    }

    public String entrar(String credencial) {
        String email = google.verificar(credencial).email().toLowerCase();
        if (!emails.contains(email)) {
            registrar(null, Acao.RECUSADO, null, null);
            throw ApiException.acessoNegado("Esta conta não tem acesso.");
        }
        return abrir(email);
    }

    // Só para quem o Google acabou de confirmar
    public String abrir(String email) {
        email = email.toLowerCase();
        String token = TokenAleatorio.novo();
        banco.update("DELETE FROM admin_sessao WHERE expira_em < now()");
        banco.update("INSERT INTO admin_sessao (token_hash, email, expira_em) VALUES (?, ?, now() + make_interval(secs => ?))",
                TokenAleatorio.hash(token), email, VALIDADE.toSeconds());
        registrar(email, Acao.ENTROU, null, null);
        return token;
    }

    // Confere a lista a cada pedido: quem sai dela perde o acesso na hora.
    public Optional<String> ler(String token) {
        return banco.queryForList("SELECT email FROM admin_sessao WHERE token_hash = ? AND expira_em > now()", String.class, TokenAleatorio.hash(token))
                .stream().filter(emails::contains).findFirst();
    }

    public void sair(String token) {
        ler(token).ifPresent(email -> registrar(email, Acao.SAIU, null, null));
        banco.update("DELETE FROM admin_sessao WHERE token_hash = ?", TokenAleatorio.hash(token));
    }

    public List<Registro> registros() {
        return banco.query("""
                SELECT r.id, r.email, r.acao, r.criado_em, coalesce(r.detalhe, u.nome || ' (' || u.email || ')') AS alvo
                FROM admin_registro r LEFT JOIN usuario u ON u.id = r.usuario_id ORDER BY r.id DESC LIMIT 100""",
                (r, i) -> new Registro(r.getLong("id"), r.getString("email"), Acao.valueOf(r.getString("acao")), r.getString("alvo"), r.getTimestamp("criado_em").toInstant()));
    }

    // A mesma regra que liga o AdminController
    public boolean ligada() {
        return caminho.matches("[\\w-]{32,}");
    }

    public boolean ehAdmin(String email) {
        return emails.contains(email.toLowerCase());
    }

    void registrar(String email, Acao acao, Long usuarioId, String detalhe) {
        banco.update("INSERT INTO admin_registro (email, acao, usuario_id, detalhe) VALUES (?, ?, ?, ?)", email, acao.name(), usuarioId, detalhe);
    }
}
