package com.musicMakers.Projeto.service;

import java.util.Optional;
import com.musicMakers.Projeto.domain.dto.BandaResumo;
import com.musicMakers.Projeto.domain.dto.PainelResponse;
import com.musicMakers.Projeto.repository.CandidaturaRepository;
import com.musicMakers.Projeto.repository.EventoRepository;
import com.musicMakers.Projeto.repository.FinanceiroRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.MusicaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class PainelService {

    // O próximo e mais três
    private static final int PROXIMOS = 4;
    private static final int DIAS_DO_SETLIST = 30;

    private final MembroBandaRepository membroRepository;
    private final FinanceiroRepository financeiroRepository;
    private final MusicaRepository musicaRepository;
    private final EventoRepository eventoRepository;
    private final CandidaturaRepository candidaturaRepository;
    private final EventoService eventoService;
    private final AutorizacaoService autorizacao;

    @Transactional(readOnly = true)
    public PainelResponse resumo(Long bandaId) {
        Long usuarioId = autorizacao.usuarioAtual().getId();
        var membro = bandaId == null ? membroRepository.findFirstByUsuarioIdOrderById(usuarioId) : Optional.of(autorizacao.exigirMembro(bandaId));
        if (membro.isEmpty()) {
            return new PainelResponse(null, null, null, null, null, null, null, candidaturaRepository.countByPerfilMusico_UsuarioIdAndStatus(usuarioId, "PENDENTE"), null, null);
        }
        var banda = membro.get().getBanda();
        boolean gestor = membro.get().ehGestor();
        var proximos = eventoService.proximos(membro.get(), PROXIMOS);
        LocalDate mes = LocalDate.now().withDayOfMonth(1);
        return new PainelResponse(BandaResumo.de(banda), proximos.isEmpty() ? null : proximos.getFirst(), proximos.stream().skip(1).toList(),
                financeiroRepository.meuCache(banda.getId(), usuarioId, mes.withDayOfYear(1)),
                autorizacao.podeVer(membro.get(), "financeiro") ? financeiroRepository.resumir(banda.getId(), mes, mes.plusMonths(1)) : null,
                autorizacao.podeVer(membro.get(), "repertorio") ? musicaRepository.resumir(banda.getId()) : null,
                membroRepository.countByBandaId(banda.getId()),
                gestor ? candidaturaRepository.pendentesDaBanda(banda.getId()) : null,
                autorizacao.podeVer(membro.get(), "financeiro") ? financeiroRepository.aReceber(banda.getId(), LocalDate.now(EventoService.FUSO)) : null,
                autorizacao.podeVer(membro.get(), "repertorio") ? semSetlist(banda.getId()) : null);
    }

    private PainelResponse.SemSetlist semSetlist(Long bandaId) {
        return eventoRepository.showsSemSetlist(bandaId, EventoService.agora(), EventoService.agora().plusDays(DIAS_DO_SETLIST), Limit.of(1)).stream()
                .map(e -> new PainelResponse.SemSetlist(e.getId(), e.getTitulo(), e.getInicio())).findFirst().orElse(null);
    }
}
