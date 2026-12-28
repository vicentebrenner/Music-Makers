package com.musicMakers.Projeto.service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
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

    private static final int FOTOS = 6;
    private static final int PROXIMOS = 3;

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
            return new PainelResponse(null, null, null, null, null, null, null, null, null, candidaturaRepository.countByPerfilMusico_UsuarioIdAndStatus(usuarioId, "PENDENTE"));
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
                integrantes(banda.getId()),
                gestor ? vagas(banda.getId()) : null,
                gestor ? candidaturaRepository.pendentesDaBanda(banda.getId()) : null);
    }

    private List<PainelResponse.Integrante> integrantes(Long bandaId) {
        return membroRepository.findByBandaIdOrderById(bandaId).stream().limit(FOTOS)
                .map(m -> new PainelResponse.Integrante(m.getUsuario().getNome(), m.getUsuario().getFoto())).toList();
    }

    private List<PainelResponse.VagaAberta> vagas(Long bandaId) {
        Map<Long, Long> pendentes = candidaturaRepository.contarPendentes(bandaId).stream()
                .collect(Collectors.toMap(CandidaturaRepository.Contagem::getVagaId, CandidaturaRepository.Contagem::getTotal));
        return vagaRepository.abertasDaBanda(bandaId, LocalDate.now()).stream()
                .map(v -> new PainelResponse.VagaAberta(v.getId(), v.getTitulo(), pendentes.getOrDefault(v.getId(), 0L))).toList();
    }
}
