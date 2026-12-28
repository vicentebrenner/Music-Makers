package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.CandidaturaRepository;
import com.musicMakers.Projeto.repository.ConviteBandaRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

// Só dá para bloquear a partir de algo que a pessoa já vê: assim ninguém descobre nomes testando números.
// Quem foi bloqueado não é avisado e não recebe erro diferente.
@Service
@RequiredArgsConstructor
public class BloqueioService {

    public enum Origem { MUSICO, BANDA, VAGA, CONVITE, CANDIDATURA }

    public record Bloqueado(long id, String nome, String foto, boolean banda) {
    }

    private final JdbcTemplate banco;
    private final AutorizacaoService autorizacao;
    private final PerfilMusicoRepository perfilRepository;
    private final BandaRepository bandaRepository;
    private final ConviteBandaRepository conviteRepository;
    private final CandidaturaRepository candidaturaRepository;
    private final MembroBandaRepository membroRepository;
    private final VagaService vagas;

    public List<Bloqueado> listar() {
        return banco.query("""
                SELECT x.id, coalesce(p.nome, b.nome) AS nome, coalesce(p.foto, b.foto) AS foto, x.banda_id IS NOT NULL AS banda
                FROM bloqueio x LEFT JOIN usuario p ON p.id = x.pessoa_id LEFT JOIN banda b ON b.id = x.banda_id
                WHERE x.usuario_id = ? ORDER BY x.id DESC""",
                (r, i) -> new Bloqueado(r.getLong("id"), r.getString("nome"), r.getString("foto"), r.getBoolean("banda")), eu());
    }

    @Transactional
    public void bloquear(Origem origem, String alvo) {
        switch (origem) {
            case MUSICO -> pessoa(perfilRepository.porUsername(alvo).filter(PerfilMusico::isPublico).orElseThrow(BloqueioService::naoEncontrado).getUsuario().getId());
            case BANDA -> banda(bandaRepository.findByEndereco(alvo.toLowerCase()).filter(Banda::isPublica).orElseThrow(BloqueioService::naoEncontrado).getId());
            case VAGA -> banda(vagas.buscar(numero(alvo)).banda().id());
            case CONVITE -> banda(conviteRepository.findById(numero(alvo)).filter(c -> c.getUsuarioConvidado().getId().equals(eu()))
                    .orElseThrow(BloqueioService::naoEncontrado).getBanda().getId());
            case CANDIDATURA -> {
                var candidatura = candidaturaRepository.findById(numero(alvo)).orElseThrow(BloqueioService::naoEncontrado);
                autorizacao.exigirGestor(candidatura.getVaga().getBanda().getId());
                pessoa(candidatura.getPerfilMusico().getUsuario().getId());
            }
        }
    }

    public void desbloquear(Long id) {
        banco.update("DELETE FROM bloqueio WHERE id = ? AND usuario_id = ?", id, eu());
    }

    private void pessoa(Long id) {
        if (id.equals(eu())) throw ApiException.conflito("Você não pode bloquear a si mesmo.");
        banco.update("INSERT INTO bloqueio (usuario_id, pessoa_id) VALUES (?, ?) ON CONFLICT DO NOTHING", eu(), id);
    }

    private void banda(Long id) {
        if (membroRepository.existsByBandaIdAndUsuarioId(id, eu())) throw ApiException.conflito("Você faz parte desta banda. Saia dela antes de bloquear.");
        banco.update("INSERT INTO bloqueio (usuario_id, banda_id) VALUES (?, ?) ON CONFLICT DO NOTHING", eu(), id);
    }

    private Long eu() {
        return autorizacao.usuarioAtual().getId();
    }

    private static Long numero(String alvo) {
        if (!alvo.matches("\\d{1,18}")) throw naoEncontrado();
        return Long.valueOf(alvo);
    }

    private static ApiException naoEncontrado() {
        return ApiException.naoEncontrado("Página não encontrada.");
    }
}
