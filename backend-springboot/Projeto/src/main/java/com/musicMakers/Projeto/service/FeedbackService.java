package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.FeedbackRequest;
import com.musicMakers.Projeto.domain.dto.FeedbackResponse;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.service.EmailService.Mensagem;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class FeedbackService {

    public record Feedback(long id, int nota, String texto, String nome, String email, String bandas, Instant criadoEm) {
    }

    // media vazia: ninguém respondeu ainda
    public record Recebidos(BigDecimal media, int total, List<Feedback> itens) {
    }

    private static final int POR_DIA = 2;
    // O plano grátis do Resend manda 100 por dia. Daqui para cima, muita conta junta enche só a lista do admin
    private static final int COM_EMAIL_POR_DIA = 10;
    // Só opina quem já usou: dias diferentes em que abriu o app
    private static final int DIAS_DE_USO = 5;
    private static final int NA_LISTA = 100;
    private static final String HOJE = "(criado_em AT TIME ZONE 'America/Sao_Paulo')::date = ?";

    private final JdbcTemplate banco;
    private final UsuarioRepository usuarioRepository;
    private final AutorizacaoService autorizacao;
    private final AdminService admin;
    private final EmailService emailService;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    public FeedbackResponse situacao() {
        Long id = autorizacao.usuarioAtual().getId();
        boolean convida = banco.queryForObject("""
                SELECT (SELECT count(DISTINCT dia) FROM acesso WHERE usuario_id = u.id) >= ?
                AND NOT EXISTS (SELECT 1 FROM feedback WHERE usuario_id = u.id)
                AND (feedback_adiado_em IS NULL OR feedback_adiado_em < now() - interval '90 days') FROM usuario u WHERE id = ?""", Boolean.class, DIAS_DE_USO, id);
        return new FeedbackResponse(convida, Math.max(0, POR_DIA - deHoje(id).size()));
    }

    @Transactional
    public void enviar(FeedbackRequest dados) {
        Usuario usuario = autorizacao.usuarioAtual();
        // Um pedido por vez de cada conta: dois juntos não passam do limite
        banco.queryForList("SELECT id FROM usuario WHERE id = ? FOR UPDATE", usuario.getId());
        String texto = Campos.limpar(dados.texto());
        var hoje = deHoje(usuario.getId());
        // A resposta se perdeu e a pessoa tocou de novo: já está guardado
        if (hoje.stream().anyMatch(f -> dados.nota().equals(((Number) f.get("nota")).intValue()) && Objects.equals(texto, f.get("texto")))) return;
        if (hoje.size() >= POR_DIA) throw ApiException.muitosFeedbacks();
        banco.update("INSERT INTO feedback (usuario_id, nota, texto) VALUES (?, ?, ?)", usuario.getId(), dados.nota(), texto);
        if (banco.queryForObject("SELECT count(*) FROM feedback WHERE " + HOJE, Integer.class, AcessoService.hoje()) <= COM_EMAIL_POR_DIA) avisar(usuario, dados.nota(), texto);
    }

    public void adiar() {
        banco.update("UPDATE usuario SET feedback_adiado_em = now() WHERE id = ?", autorizacao.usuarioAtual().getId());
    }

    public Recebidos recebidos() {
        var itens = banco.query("""
                SELECT f.*, u.nome, u.email, (SELECT string_agg(b.nome, ', ' ORDER BY m.id) FROM membro_banda m JOIN banda b ON b.id = m.banda_id
                    WHERE m.usuario_id = u.id AND b.teste_de IS NULL) AS bandas
                FROM feedback f JOIN usuario u ON u.id = f.usuario_id ORDER BY f.id DESC LIMIT ?""",
                (r, i) -> new Feedback(r.getLong("id"), r.getInt("nota"), r.getString("texto"), r.getString("nome"), r.getString("email"), r.getString("bandas"),
                        r.getTimestamp("criado_em").toInstant()), NA_LISTA);
        return banco.queryForObject("SELECT round(avg(nota), 1) AS media, count(*) AS total FROM feedback", (r, i) -> new Recebidos(r.getBigDecimal("media"), r.getInt("total"), itens));
    }

    private List<Map<String, Object>> deHoje(Long usuarioId) {
        return banco.queryForList("SELECT nota, texto FROM feedback WHERE usuario_id = ? AND " + HOJE, usuarioId, AcessoService.hoje());
    }

    private void avisar(Usuario quem, int nota, String texto) {
        var dados = Map.of("nome", quem.getNome(), "nota", String.valueOf(nota), "estrelas", "★".repeat(nota) + "☆".repeat(5 - nota), "comentario", texto == null ? "" : texto);
        emailService.enviar(admin.getEmails().stream().map(email -> new Mensagem(usuarioRepository.findFirstByEmailIgnoreCase(email).orElseGet(() -> semConta(email)), "FEEDBACK", frontendUrl + "/painel", dados)).toList());
    }

    // Admin que ainda não criou conta no app também recebe
    private static Usuario semConta(String email) {
        Usuario usuario = new Usuario();
        usuario.setEmail(email);
        return usuario;
    }
}
