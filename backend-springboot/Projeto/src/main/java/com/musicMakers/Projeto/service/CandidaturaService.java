package com.musicMakers.Projeto.service;

import java.util.Map;
import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.repository.BloqueioRepository;
import com.musicMakers.Projeto.domain.dto.CandidaturaRequest;
import com.musicMakers.Projeto.domain.dto.CandidaturaResponse;
import com.musicMakers.Projeto.domain.dto.PerfilPublicoResponse;
import com.musicMakers.Projeto.domain.dto.VagaResponse;
import com.musicMakers.Projeto.domain.entity.Candidatura;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.domain.entity.Vaga;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.CandidaturaRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.repository.VagaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CandidaturaService {

    private static final String PENDENTE = "PENDENTE";

    private final CandidaturaRepository candidaturaRepository;
    private final VagaRepository vagaRepository;
    private final PerfilMusicoRepository perfilRepository;
    private final MembroBandaRepository membroRepository;
    private final ConviteService convites;
    private final AvisoService avisos;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;
    private final BloqueioRepository bloqueioRepository;

    @Transactional
    public void candidatar(CandidaturaRequest dados) {
        Long usuarioId = autorizacao.usuarioAtual().getId();
        PerfilMusico perfil = perfilRepository.findByUsuarioId(usuarioId);
        if (perfil == null || Campos.limpar(perfil.getInstrumentosPrincipais()) == null) {
            throw ApiException.conflito("Complete seu perfil de músico antes de se candidatar.");
        }
        Vaga vaga = carregarVaga(dados.vagaId());
        if (!vaga.aceitaCandidaturas()) throw ApiException.conflito("Esta vaga não está mais aberta para candidaturas.");
        if (membroRepository.existsByBandaIdAndUsuarioId(vaga.getBanda().getId(), usuarioId)) throw ApiException.conflito("Você já faz parte desta banda.");
        if (vaga.getBanda().getTesteDe() != null) throw ApiException.naoEncontrado("Vaga não encontrada.");
        if (candidaturaRepository.existsByVagaIdAndPerfilMusicoId(vaga.getId(), perfil.getId())) {
            throw ApiException.conflito("Você já se candidatou a esta vaga.");
        }
        Candidatura candidatura = new Candidatura();
        candidatura.setVaga(vaga);
        candidatura.setPerfilMusico(perfil);
        candidatura.setMensagem(Campos.limpar(dados.mensagem()));
        candidatura.setStatus(PENDENTE);
        candidatura.setMostraContato(Boolean.TRUE.equals(dados.mostraContato()));
        candidaturaRepository.save(candidatura);
        if (!bloqueioRepository.porGestorDa(vaga.getBanda().getId(), usuarioId)) avisos.candidatura(vaga);
    }

    @Transactional(readOnly = true)
    public List<CandidaturaResponse> listarPorVaga(Long vagaId) {
        Vaga vaga = carregarVaga(vagaId);
        autorizacao.exigirGestor(vaga.getBanda().getId());
        return candidaturaRepository.daVaga(vagaId).stream()
                .map(c -> CandidaturaResponse.de(c, null, PerfilPublicoResponse.doCandidato(c.getPerfilMusico(), "APROVADO".equals(c.getStatus()), c.isMostraContato()),
                        Compatibilidade.comparar(vaga, c.getPerfilMusico()))).toList();
    }

    @Transactional(readOnly = true)
    public List<CandidaturaResponse> listarMinhas() {
        return candidaturaRepository.findByPerfilMusico_UsuarioIdOrderByIdDesc(autorizacao.usuarioAtual().getId()).stream()
                .map(c -> CandidaturaResponse.de(c, VagaResponse.de(c.getVaga(), null, null, null), null, null)).toList();
    }

    // Aprovar manda o convite: a pessoa só entra na banda quando aceitar.
    @Transactional
    public void avaliar(Long id, boolean aprovada) {
        Candidatura candidatura = carregar(id);
        Vaga vaga = candidatura.getVaga();
        autorizacao.exigirGestor(vaga.getBanda().getId());
        exigirPendente(candidatura);
        candidatura.setStatus(aprovada ? "APROVADO" : "REJEITADO");
        Usuario musico = candidatura.getPerfilMusico().getUsuario();
        historico.daPessoa(aprovada ? Tipo.CANDIDATURA_APROVADA : Tipo.CANDIDATURA_RECUSADA, vaga.getBanda(), musico, vaga.getTitulo(), Map.of(), Map.of());
        if (aprovada) convites.garantir(vaga.getBanda(), musico);
        if (!bloqueioRepository.existsByUsuarioIdAndBandaId(musico.getId(), vaga.getBanda().getId())) avisos.candidaturaAvaliada(vaga, musico, aprovada);
    }

    @Transactional
    public void desistir(Long id) {
        Candidatura candidatura = carregar(id);
        autorizacao.exigirProprioUsuario(candidatura.getPerfilMusico().getUsuario().getId());
        exigirPendente(candidatura);
        avisos.candidaturaRetirada(candidatura.getVaga());
        candidaturaRepository.delete(candidatura);
    }

    private void exigirPendente(Candidatura candidatura) {
        if (!PENDENTE.equals(candidatura.getStatus())) throw ApiException.conflito("Esta candidatura já foi avaliada.");
    }

    private Candidatura carregar(Long id) {
        return candidaturaRepository.travar(id).orElseThrow(() -> ApiException.naoEncontrado("Candidatura não encontrada."));
    }

    private Vaga carregarVaga(Long id) {
        return vagaRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Vaga não encontrada."));
    }
}
