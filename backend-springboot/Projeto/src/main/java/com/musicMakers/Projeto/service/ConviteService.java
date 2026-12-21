package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.ConviteRequest;
import com.musicMakers.Projeto.domain.dto.ConviteResponse;
import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.ConviteBanda;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.ConviteBandaRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ConviteService {

    private static final String PENDENTE = "PENDENTE";
    private static final int TAMANHO_FUNCAO = 100;

    private final ConviteBandaRepository conviteRepository;
    private final BandaRepository bandaRepository;
    private final UsuarioRepository usuarioRepository;
    private final PerfilMusicoRepository perfilRepository;
    private final MembroBandaRepository membroRepository;
    private final AvisoService avisos;
    private final AutorizacaoService autorizacao;

    public List<ConviteResponse> listarPendentes() {
        return conviteRepository.findByUsuarioConvidadoIdAndStatusOrderById(autorizacao.usuarioAtual().getId(), PENDENTE)
                .stream().map(ConviteResponse::de).toList();
    }

    public List<ConviteResponse> listarEnviados(Long bandaId) {
        autorizacao.exigirModulo(bandaId, "membros");
        return conviteRepository.findByBandaIdOrderById(bandaId).stream().map(ConviteResponse::de).toList();
    }

    @Transactional
    public ConviteResponse enviar(ConviteRequest dados) {
        autorizacao.exigirGestor(dados.bandaId());
        Usuario convidado = usuarioRepository.findById(dados.usuarioConvidadoId())
                .orElseThrow(() -> ApiException.naoEncontrado("Músico não encontrado."));
        if (membroRepository.existsByBandaIdAndUsuarioId(dados.bandaId(), convidado.getId())) {
            throw ApiException.conflito("Este músico já é integrante da sua banda.");
        }
        if (conviteRepository.existsByBandaIdAndUsuarioConvidadoIdAndStatus(dados.bandaId(), convidado.getId(), PENDENTE)) {
            throw ApiException.conflito("Já existe um convite pendente para este músico.");
        }
        ConviteBanda convite = criar(bandaRepository.findById(dados.bandaId()).orElseThrow(), convidado);
        avisos.convite(convite.getBanda(), convidado);
        return ConviteResponse.de(convite);
    }

    // Quem foi aprovado em uma vaga já pode ter convite ou estar na banda.
    void garantir(Banda banda, Usuario convidado) {
        if (membroRepository.existsByBandaIdAndUsuarioId(banda.getId(), convidado.getId())
                || conviteRepository.existsByBandaIdAndUsuarioConvidadoIdAndStatus(banda.getId(), convidado.getId(), PENDENTE)) return;
        criar(banda, convidado);
    }

    private ConviteBanda criar(Banda banda, Usuario convidado) {
        ConviteBanda convite = new ConviteBanda();
        convite.setBanda(banda);
        convite.setUsuarioGestor(autorizacao.usuarioAtual());
        convite.setUsuarioConvidado(convidado);
        return conviteRepository.save(convite);
    }

    @Transactional
    public MembroBanda aceitar(Long id) {
        ConviteBanda convite = responder(id, "ACEITO");
        Long usuarioId = convite.getUsuarioConvidado().getId();
        if (membroRepository.existsByBandaIdAndUsuarioId(convite.getBanda().getId(), usuarioId)) {
            throw ApiException.conflito("Você já faz parte desta banda.");
        }
        PerfilMusico perfil = perfilRepository.findByUsuarioId(usuarioId);
        String instrumentos = perfil == null ? null : perfil.getInstrumentosPrincipais();

        MembroBanda membro = new MembroBanda();
        membro.setBanda(convite.getBanda());
        membro.setUsuario(convite.getUsuarioConvidado());
        membro.setGestor(false);
        membro.setFuncao(instrumentos == null || instrumentos.isBlank() ? "Músico"
                : instrumentos.substring(0, Math.min(instrumentos.length(), TAMANHO_FUNCAO)));
        avisos.conviteRespondido(convite.getBanda(), true);
        return membroRepository.save(membro);
    }

    @Transactional
    public void recusar(Long id) {
        avisos.conviteRespondido(responder(id, "RECUSADO").getBanda(), false);
    }

    @Transactional
    public void cancelar(Long id) {
        ConviteBanda convite = carregar(id);
        autorizacao.exigirGestor(convite.getBanda().getId());
        exigirPendente(convite);
        avisos.conviteCancelado(convite.getBanda(), convite.getUsuarioConvidado());
        conviteRepository.delete(convite);
    }

    private ConviteBanda responder(Long id, String status) {
        ConviteBanda convite = carregar(id);
        autorizacao.exigirProprioUsuario(convite.getUsuarioConvidado().getId());
        exigirPendente(convite);
        convite.setStatus(status);
        convite.setDataResposta(LocalDateTime.now());
        return convite;
    }

    private void exigirPendente(ConviteBanda convite) {
        if (!PENDENTE.equals(convite.getStatus())) throw ApiException.conflito("Este convite já foi respondido.");
    }

    private ConviteBanda carregar(Long id) {
        return conviteRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Convite não encontrado."));
    }
}
