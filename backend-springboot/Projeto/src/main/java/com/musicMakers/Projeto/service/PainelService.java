package com.musicMakers.Projeto.service;

import java.util.Optional;
import com.musicMakers.Projeto.domain.dto.BandaResumo;
import com.musicMakers.Projeto.domain.dto.PainelResponse;
import com.musicMakers.Projeto.repository.CandidaturaRepository;
import com.musicMakers.Projeto.repository.FinanceiroRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.MusicaRepository;
import com.musicMakers.Projeto.repository.VagaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class PainelService {

    private final MembroBandaRepository membroRepository;
    private final FinanceiroRepository financeiroRepository;
    private final MusicaRepository musicaRepository;
    private final VagaRepository vagaRepository;
    private final CandidaturaRepository candidaturaRepository;
    private final EventoService eventoService;
    private final AutorizacaoService autorizacao;

    @Transactional(readOnly = true)
    public PainelResponse resumo(Long bandaId) {
        Long usuarioId = autorizacao.usuarioAtual().getId();
        var membro = bandaId == null ? membroRepository.findFirstByUsuarioIdOrderById(usuarioId) : Optional.of(autorizacao.exigirMembro(bandaId));
        if (membro.isEmpty()) {
            return new PainelResponse(null, null, null, null, null, null, candidaturaRepository.countByPerfilMusico_UsuarioIdAndStatus(usuarioId, "PENDENTE"));
        }
        var banda = membro.get().getBanda();
        boolean gestor = Boolean.TRUE.equals(membro.get().getGestor());
        LocalDate mes = LocalDate.now().withDayOfMonth(1);
        return new PainelResponse(BandaResumo.de(banda), eventoService.proximo(membro.get()).orElse(null),
                autorizacao.podeVer(membro.get(), "financeiro") ? financeiroRepository.resumir(banda.getId(), mes, mes.plusMonths(1)) : null,
                autorizacao.podeVer(membro.get(), "repertorio") ? musicaRepository.resumir(banda.getId()) : null,
                autorizacao.podeVer(membro.get(), "membros") ? membroRepository.countByBandaId(banda.getId()) : null,
                gestor ? vagaRepository.contarAbertas(banda.getId(), LocalDate.now()) : null,
                gestor ? candidaturaRepository.countByVaga_Banda_IdAndStatus(banda.getId(), "PENDENTE") : null);
    }
}
