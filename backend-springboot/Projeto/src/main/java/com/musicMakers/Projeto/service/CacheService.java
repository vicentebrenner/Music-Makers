package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.CacheRequest;
import com.musicMakers.Projeto.domain.dto.CacheResponse;
import com.musicMakers.Projeto.domain.entity.Evento;
import com.musicMakers.Projeto.domain.entity.Financeiro;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.FinanceiroRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

// Cada parte do cachê é uma despesa do show com a pessoa que recebe: pendente até ser paga, já contando no caixa.
@Service
@RequiredArgsConstructor
public class CacheService {

    private static final String MODULO = "financeiro";

    private final EventoService eventos;
    private final FinanceiroRepository financeiroRepository;
    private final MembroBandaRepository membroRepository;
    private final BandaRepository bandaRepository;
    private final AutorizacaoService autorizacao;

    @Transactional(readOnly = true)
    public CacheResponse buscar(Long eventoId) {
        Evento evento = eventos.carregarDaMinhaBanda(eventoId);
        MembroBanda eu = autorizacao.exigirMembro(evento.getBanda().getId());
        List<Financeiro> lancamentos = financeiroRepository.findByEventoIdOrderById(eventoId);
        if (!autorizacao.podeVer(eu, MODULO)) {
            return new CacheResponse(false, null, null, partes(lancamentos, p -> p.getPessoa().getId().equals(eu.getUsuario().getId())), null);
        }
        return new CacheResponse(true, somar(lancamentos, f -> "RECEITA".equals(f.getTipo())),
                somar(lancamentos, f -> "DESPESA".equals(f.getTipo()) && f.getPessoa() == null), partes(lancamentos, p -> true),
                membroRepository.findByBandaIdOrderById(evento.getBanda().getId()).stream()
                        .map(m -> new CacheResponse.Pessoa(m.getUsuario().getId(), m.getUsuario().getNome())).toList());
    }

    // Refaz só o que falta pagar. Quem já recebeu fica como está.
    @Transactional
    public void dividir(Long eventoId, List<CacheRequest.Parte> partes) {
        Evento evento = eventos.carregarDaMinhaBanda(eventoId);
        Long bandaId = evento.getBanda().getId();
        autorizacao.exigirModulo(bandaId, MODULO);
        bandaRepository.travar(bandaId);
        var pessoas = new HashSet<Long>();
        for (var parte : partes) if (!pessoas.add(parte.usuarioId())) throw ApiException.invalido("A mesma pessoa está duas vezes na divisão.");

        List<Financeiro> antigas = financeiroRepository.findByEventoIdOrderById(eventoId).stream().filter(CacheService::ehParte).toList();
        if (antigas.stream().anyMatch(p -> pago(p) && pessoas.contains(p.getPessoa().getId()))) {
            throw ApiException.conflito("Quem já recebeu não entra de novo na divisão.");
        }
        Map<Long, Usuario> membros = membroRepository.findByBandaIdOrderById(bandaId).stream().map(MembroBanda::getUsuario)
                .collect(Collectors.toMap(Usuario::getId, Function.identity()));
        if (!membros.keySet().containsAll(pessoas)) throw ApiException.naoEncontrado("Membro não encontrado.");

        financeiroRepository.deleteAll(antigas.stream().filter(p -> !pago(p)).toList());
        financeiroRepository.saveAll(partes.stream().map(parte -> {
            Financeiro lancamento = new Financeiro();
            lancamento.setBanda(evento.getBanda());
            lancamento.setEvento(evento);
            lancamento.setPessoa(membros.get(parte.usuarioId()));
            lancamento.setTipo("DESPESA");
            lancamento.setDescricao(lancamento.getPessoa().getNome());
            lancamento.setCategoria("Cachê");
            lancamento.setValor(parte.valor());
            lancamento.setDataTransacao(evento.getInicio().toLocalDate());
            lancamento.setStatus("PENDENTE");
            return lancamento;
        }).toList());
    }

    private static boolean ehParte(Financeiro lancamento) {
        return lancamento.getPessoa() != null && "DESPESA".equals(lancamento.getTipo());
    }

    private static boolean pago(Financeiro lancamento) {
        return !"PENDENTE".equals(lancamento.getStatus());
    }

    private static List<CacheResponse.Parte> partes(List<Financeiro> lancamentos, Predicate<Financeiro> filtro) {
        return lancamentos.stream().filter(CacheService::ehParte).filter(filtro)
                .map(p -> new CacheResponse.Parte(p.getId(), p.getPessoa().getId(), p.getPessoa().getNome(), p.getValor(), pago(p))).toList();
    }

    private static BigDecimal somar(List<Financeiro> lancamentos, Predicate<Financeiro> filtro) {
        return lancamentos.stream().filter(filtro).map(Financeiro::getValor).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
