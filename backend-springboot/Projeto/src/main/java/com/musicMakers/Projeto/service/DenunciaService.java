package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.DenunciaRequest;
import com.musicMakers.Projeto.domain.entity.Aviso;
import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.CandidaturaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.service.AdminControleService.Publico;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class DenunciaService {

    public enum Tipo { MUSICO, BANDA, VAGA, CANDIDATURA }

    public enum Motivo { GOLPE, OFENSA, SEXUAL, FALSO, OUTRO }

    // nome vazio: o que foi denunciado já foi excluído. quem vazio: sem conta, ou a conta foi excluída
    // mensagem e autorId só na candidatura: o que foi escrito e a conta de quem escreveu
    public record Denuncia(long id, Tipo tipo, long alvoId, String nome, String caminho, String mensagem, Long autorId, Motivo motivo, String detalhe, String quem, Instant criadaEm) {
    }

    private static final int NA_LISTA = 100;

    private final JdbcTemplate banco;
    private final PerfilMusicoRepository perfilRepository;
    private final BandaRepository bandaRepository;
    private final UsuarioRepository usuarioRepository;
    private final CandidaturaRepository candidaturaRepository;
    private final VagaService vagas;
    private final AutorizacaoService autorizacao;
    private final AvisoService avisos;
    private final AdminService admin;

    private record Alvo(Long id, String nome) {
    }

    @Transactional
    public void criar(DenunciaRequest dados) {
        Alvo alvo = achar(dados.tipo(), dados.alvo()).orElseThrow(() -> ApiException.naoEncontrado("Página não encontrada."));
        int nova = banco.update("INSERT INTO denuncia (tipo, alvo_id, motivo, detalhe, usuario_id) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
                dados.tipo().name(), alvo.id(), dados.motivo().name(), Campos.limpar(dados.detalhe()), autorizacao.usuarioOpcional().map(Usuario::getId).orElse(null));
        // Um aviso só por página, mesmo com muita gente denunciando
        Integer abertas = banco.queryForObject("SELECT count(*) FROM denuncia WHERE tipo = ? AND alvo_id = ? AND resolvida_em IS NULL", Integer.class, dados.tipo().name(), alvo.id());
        if (nova == 1 && abertas == 1) {
            avisos.doApp(Aviso.Tipo.DENUNCIA, alvo.nome(), admin.getEmails().stream().flatMap(e -> usuarioRepository.findFirstByEmailIgnoreCase(e).stream()).toList());
        }
    }

    public List<Denuncia> abertas() {
        return banco.query("""
                SELECT d.*, coalesce(m.nome, b.nome, v.titulo, a.nome) AS nome, coalesce('/m/' || m.username, '/b/' || b.endereco, '/v/' || v.id) AS caminho, c.mensagem, a.id AS autor, q.email AS quem
                FROM denuncia d
                LEFT JOIN perfil_musico p ON d.tipo = 'MUSICO' AND p.id = d.alvo_id LEFT JOIN usuario m ON m.id = p.usuario_id
                LEFT JOIN banda b ON d.tipo = 'BANDA' AND b.id = d.alvo_id
                LEFT JOIN vaga v ON d.tipo = 'VAGA' AND v.id = d.alvo_id
                LEFT JOIN candidatura c ON d.tipo = 'CANDIDATURA' AND c.id = d.alvo_id LEFT JOIN perfil_musico pc ON pc.id = c.perfil_musico_id LEFT JOIN usuario a ON a.id = pc.usuario_id
                LEFT JOIN usuario q ON q.id = d.usuario_id
                WHERE d.resolvida_em IS NULL ORDER BY d.id DESC LIMIT ?""",
                (r, i) -> new Denuncia(r.getLong("id"), Tipo.valueOf(r.getString("tipo")), r.getLong("alvo_id"), r.getString("nome"), r.getString("caminho"),
                        r.getString("mensagem"), r.getObject("autor", Long.class), Motivo.valueOf(r.getString("motivo")), r.getString("detalhe"), r.getString("quem"), r.getTimestamp("criada_em").toInstant()), NA_LISTA);
    }

    public int total() {
        return banco.queryForObject("SELECT count(*) FROM denuncia WHERE resolvida_em IS NULL", Integer.class);
    }

    boolean arquivar(Long id) {
        return banco.update("UPDATE denuncia SET resolvida_em = now() WHERE id = ? AND resolvida_em IS NULL", id) == 1;
    }

    void resolver(Publico tipo, Long alvoId) {
        banco.update("UPDATE denuncia SET resolvida_em = now() WHERE tipo = ? AND alvo_id = ? AND resolvida_em IS NULL", tipo.name(), alvoId);
    }

    @Scheduled(fixedDelayString = "P1D", initialDelayString = "PT5M")
    public void limpar() {
        banco.update("DELETE FROM denuncia WHERE resolvida_em < now() - interval '12 months'");
    }

    // Só o que está mesmo no ar
    private Optional<Alvo> achar(Tipo tipo, String alvo) {
        return switch (tipo) {
            case MUSICO -> perfilRepository.porUsername(alvo).filter(PerfilMusico::isPublico).map(p -> new Alvo(p.getId(), p.getUsuario().getNome()));
            case BANDA -> bandaRepository.findByEndereco(alvo.toLowerCase()).filter(Banda::isPublica).map(b -> new Alvo(b.getId(), b.getNome()));
            // Só quem recebeu a candidatura denuncia
            case CANDIDATURA -> Optional.of(alvo).filter(a -> a.matches("\\d{1,18}")).flatMap(a -> candidaturaRepository.findById(Long.valueOf(a))).filter(c -> {
                if (autorizacao.usuarioOpcional().isEmpty()) return false;
                autorizacao.exigirGestor(c.getVaga().getBanda().getId());
                return true;
            }).map(c -> new Alvo(c.getId(), c.getPerfilMusico().getUsuario().getNome()));
            case VAGA -> Optional.of(alvo).filter(a -> a.matches("\\d{1,18}")).map(a -> vagas.buscar(Long.valueOf(a))).map(v -> new Alvo(v.id(), v.titulo()));
        };
    }
}
