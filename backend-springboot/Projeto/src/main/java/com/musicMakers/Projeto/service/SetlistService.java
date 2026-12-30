package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.SetlistResponse;
import com.musicMakers.Projeto.domain.entity.Evento;
import com.musicMakers.Projeto.domain.entity.Musica;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.MusicaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SetlistService {

    private static final String MODULO = "repertorio";

    private final EventoService eventos;
    private final MusicaService musicas;
    private final MusicaRepository musicaRepository;
    private final BandaRepository bandaRepository;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;

    @Transactional(readOnly = true)
    public SetlistResponse buscar(Long eventoId) {
        Evento evento = eventos.carregarDaMinhaBanda(eventoId);
        boolean podeEditar = autorizacao.podeVer(autorizacao.exigirMembro(evento.getBanda().getId()), MODULO);
        // Música excluída deixa um espaço vazio na ordem.
        return new SetlistResponse(podeEditar, musicas.montar(evento.getSetlist().stream().filter(Objects::nonNull).toList(), podeEditar));
    }

    @Transactional
    public void salvar(Long eventoId, List<Long> ordem, List<Long> vista) {
        Evento evento = eventos.carregarDaMinhaBanda(eventoId);
        autorizacao.exigirModulo(evento.getBanda().getId(), MODULO);
        bandaRepository.travar(evento.getBanda().getId());
        if (vista != null && !vista.equals(evento.getSetlist().stream().filter(Objects::nonNull).map(Musica::getId).toList())) {
            throw ApiException.conflito("Outra pessoa alterou o setlist. Veja como ficou e tente de novo.");
        }
        if (new HashSet<>(ordem).size() != ordem.size()) throw ApiException.invalido("A mesma música está duas vezes no setlist.");
        Map<Long, Musica> daBanda = musicaRepository.findByBandaIdOrderByNome(evento.getBanda().getId()).stream()
                .collect(Collectors.toMap(Musica::getId, Function.identity()));
        if (!daBanda.keySet().containsAll(ordem)) throw ApiException.naoEncontrado("Música não encontrada.");
        String antes = nomes(evento);
        evento.getSetlist().clear();
        ordem.forEach(id -> evento.getSetlist().add(daBanda.get(id)));
        historico.setlist(evento, antes, nomes(evento));
    }

    private static String nomes(Evento evento) {
        return evento.getSetlist().stream().filter(Objects::nonNull).map(Musica::getNome).collect(Collectors.joining("\n"));
    }
}
