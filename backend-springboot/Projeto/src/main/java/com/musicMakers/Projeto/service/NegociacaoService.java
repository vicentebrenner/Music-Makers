package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.*;
import com.musicMakers.Projeto.domain.entity.Aviso;
import com.musicMakers.Projeto.domain.entity.Evento;
import com.musicMakers.Projeto.domain.entity.Financeiro;
import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.domain.entity.Negociacao;
import com.musicMakers.Projeto.domain.entity.Negociacao.Etapa;
import com.musicMakers.Projeto.domain.entity.NegociacaoEtapa;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.EventoRepository;
import com.musicMakers.Projeto.repository.FinanceiroRepository;
import com.musicMakers.Projeto.repository.NegociacaoEtapaRepository;
import com.musicMakers.Projeto.repository.NegociacaoRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.service.EventoService.Alcance;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

// O funil de shows. Tem valor e contato de contratante: só gestor e quem recebeu o módulo.
@Service
@RequiredArgsConstructor
public class NegociacaoService {

    static final String MODULO = "negociacoes";
    private static final int POR_BANDA = 300;
    private static final int PARADO_DIAS = 7;
    private static final int AVISA_AS = 9;

    private final NegociacaoRepository negociacaoRepository;
    private final NegociacaoEtapaRepository etapaRepository;
    private final EventoRepository eventoRepository;
    private final BandaRepository bandaRepository;
    private final FinanceiroRepository financeiroRepository;
    private final EventoService eventos;
    private final FinanceiroService financeiro;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;
    private final AvisoService avisos;

    @Transactional(readOnly = true)
    public List<NegociacaoResponse> listar(Long bandaId) {
        autorizacao.exigirModulo(bandaId, MODULO);
        var todas = negociacaoRepository.daBanda(bandaId);
        var dias = todas.stream().map(Negociacao::getDia).filter(Objects::nonNull).sorted().toList();
        List<Evento> agenda = dias.isEmpty() ? List.of() : eventoRepository.listar(bandaId, dias.getFirst().atStartOfDay(), dias.getLast().plusDays(1).atStartOfDay());
        return todas.stream().map(n -> NegociacaoResponse.de(n, ocupada(n, todas, agenda))).toList();
    }

    @Transactional(readOnly = true)
    public List<NegociacaoResponse.Passagem> etapas(Long id) {
        carregar(id);
        return etapaRepository.findByNegociacaoIdOrderByIdDesc(id).stream().map(NegociacaoResponse.Passagem::de).toList();
    }

    @Transactional
    public void criar(Long bandaId, NegociacaoRequest dados) {
        autorizacao.exigirModulo(bandaId, MODULO);
        var banda = bandaRepository.travar(bandaId);
        if (negociacaoRepository.countByBandaId(bandaId) >= POR_BANDA) throw ApiException.conflito("A banda já tem 300 negociações. Exclua as antigas para criar outra.");
        Negociacao nova = new Negociacao();
        nova.setBanda(banda);
        preencher(nova, dados);
        mover(nova, dados.etapa() == null || dados.etapa() == Etapa.PERDIDA ? Etapa.CONTATO : dados.etapa(), null);
        historico.registrar(Tipo.NEGOCIACAO_CRIADA, banda, nova.getTitulo(), Map.of(), campos(nova));
    }

    @Transactional
    public void atualizar(Long id, NegociacaoRequest dados) {
        Negociacao negociacao = carregar(id);
        var antes = campos(negociacao);
        int versao = NegociacaoResponse.versao(negociacao);
        preencher(negociacao, dados);
        Campos.exigirVersao(dados.versao(), versao, NegociacaoResponse.versao(negociacao));
        negociacao.setMudouEm(Instant.now());
        historico.registrar(Tipo.NEGOCIACAO_MUDADA, negociacao.getBanda(), negociacao.getTitulo(), antes, campos(negociacao));
    }

    @Transactional
    public void mudarEtapa(Long id, EtapaRequest dados) {
        Negociacao negociacao = carregar(id);
        if (dados.etapa() == negociacao.getEtapa() && dados.motivo() == negociacao.getMotivo()) return;
        if (dados.etapa() == Etapa.PERDIDA && dados.motivo() == null) throw ApiException.invalido("Informe por que o show não foi fechado.");
        var antes = campos(negociacao);
        mover(negociacao, dados.etapa(), dados.motivo());
        historico.registrar(Tipo.NEGOCIACAO_MUDADA, negociacao.getBanda(), negociacao.getTitulo(), antes, campos(negociacao));
    }

    @Transactional
    public void excluir(Long id) {
        Negociacao negociacao = carregar(id);
        historico.registrar(Tipo.NEGOCIACAO_EXCLUIDA, negociacao.getBanda(), negociacao.getTitulo(), campos(negociacao), Map.of());
        avisos.negociacaoExcluida(negociacao);
        negociacaoRepository.delete(negociacao);
    }

    // A agenda e o financeiro conferem o acesso de cada um
    @Transactional
    public Long criarShow(Long id, ShowFechadoRequest dados) {
        Negociacao negociacao = exigir(negociacaoRepository.travar(id));
        Long bandaId = negociacao.getBanda().getId();
        if (negociacao.getEvento() != null) throw ApiException.conflito("O show desta negociação já está na agenda.");
        boolean lancar = Boolean.TRUE.equals(dados.lancar());
        BigDecimal valor = negociacao.getValor(), sinal = dados.sinal();
        if (lancar && (valor == null || sinal != null && sinal.compareTo(valor) >= 0)) throw ApiException.invalido("O sinal precisa ser menor que o valor.");
        Evento show = eventos.criar(bandaId, new EventoRequest(Evento.Tipo.SHOW, negociacao.getTitulo(), dados.inicio(), dados.fim(), dados.local(), null, null, null, null, dados.avisar(), null, null));
        negociacao.setEvento(show);
        negociacao.setDia(dados.inicio().toLocalDate());
        if (negociacao.getEtapa() != Etapa.FECHADO) mover(negociacao, Etapa.FECHADO, null);
        if (lancar) {
            boolean ingles = "en".equals(autorizacao.usuarioAtual().getIdioma());
            if (sinal != null) aReceber(show, (ingles ? "Deposit: " : "Sinal: ") + negociacao.getTitulo(), sinal, EventoService.agora().toLocalDate());
            aReceber(show, sinal == null ? negociacao.getTitulo() : (ingles ? "Balance: " : "Restante: ") + negociacao.getTitulo(), sinal == null ? valor : valor.subtract(sinal), negociacao.getDia());
        }
        return show.getId();
    }

    @Transactional(readOnly = true)
    public PendenciasResponse pendencias(Long eventoId, Alcance alcance) {
        var shows = eventos.paraExcluir(eventoId, alcance);
        var pendentes = pendentes(shows);
        return new PendenciasResponse(somar(pendentes, "RECEITA"), somar(pendentes, "DESPESA"), !ligadas(shows).isEmpty());
    }

    // O show caiu: sai da agenda e leva o que estava pendente. O que já foi pago fica no financeiro
    @Transactional
    public void cancelarShow(Long eventoId, Alcance alcance, boolean avisar) {
        var shows = eventos.paraExcluir(eventoId, alcance);
        pendentes(shows).forEach(f -> financeiro.excluir(f.getId()));
        for (Negociacao n : ligadas(shows)) {
            var antes = campos(n);
            mover(n, Etapa.PERDIDA, Negociacao.Motivo.OUTRO);
            n.setEvento(null);
            historico.registrar(Tipo.NEGOCIACAO_MUDADA, n.getBanda(), n.getTitulo(), antes, campos(n));
        }
        eventos.excluir(eventoId, alcance, avisar);
    }

    // Só o que a pessoa pode ver e mudar
    private List<Financeiro> pendentes(List<Evento> shows) {
        return pode(shows, "financeiro") ? financeiroRepository.pendentes(ids(shows)) : List.of();
    }

    private List<Negociacao> ligadas(List<Evento> shows) {
        return pode(shows, MODULO) ? negociacaoRepository.findByEventoIdIn(ids(shows)).stream().filter(n -> n.getEtapa() != Etapa.PERDIDA).toList() : List.of();
    }

    private boolean pode(List<Evento> shows, String modulo) {
        return autorizacao.podeVer(autorizacao.exigirMembro(shows.getFirst().getBanda().getId()), modulo);
    }

    private static List<Long> ids(List<Evento> shows) {
        return shows.stream().map(Evento::getId).toList();
    }

    private static BigDecimal somar(List<Financeiro> lancamentos, String tipo) {
        return lancamentos.stream().filter(f -> tipo.equals(f.getTipo())).map(Financeiro::getValor).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private void aReceber(Evento show, String descricao, BigDecimal valor, LocalDate dia) {
        financeiro.adicionar(show.getBanda().getId(), new FinanceiroRequest("RECEITA", descricao, valor, dia, "Show", "PENDENTE", show.getId(), null));
    }

    // De manhã, ou assim que o servidor acordar
    @Scheduled(fixedDelayString = "PT15M", initialDelayString = "PT2M")
    @Transactional
    public void lembrar() {
        LocalDateTime agora = EventoService.agora();
        if (agora.getHour() < AVISA_AS) return;
        LocalDate hoje = agora.toLocalDate();
        for (Negociacao n : negociacaoRepository.paraAvisar(hoje, hoje.minusDays(PARADO_DIAS), Instant.now().minus(Duration.ofDays(PARADO_DIAS)))) {
            boolean passo = n.getProximoEm() != null && (n.getAvisadoEm() == null || n.getAvisadoEm().isBefore(n.getProximoEm()));
            avisos.negociacao(passo ? Aviso.Tipo.NEGOCIACAO_PASSO : Aviso.Tipo.NEGOCIACAO_PARADA, n);
            n.setAvisadoEm(hoje);
        }
    }

    // Outro compromisso no dia, ou outra negociação que já reservou a data
    private static boolean ocupada(Negociacao n, List<Negociacao> todas, List<Evento> agenda) {
        LocalDate dia = n.getDia();
        if (dia == null || n.getEtapa() == Etapa.PERDIDA || dia.isBefore(EventoService.agora().toLocalDate())) return false;
        Long meu = n.getEvento() == null ? null : n.getEvento().getId();
        return agenda.stream().anyMatch(e -> !e.getId().equals(meu) && e.getInicio().toLocalDate().equals(dia))
                || todas.stream().anyMatch(o -> o != n && dia.equals(o.getDia()) && o.getEvento() == null && (o.getEtapa() == Etapa.RESERVADA || o.getEtapa() == Etapa.FECHADO));
    }

    private void mover(Negociacao n, Etapa etapa, Negociacao.Motivo motivo) {
        n.setEtapa(etapa);
        n.setMotivo(etapa == Etapa.PERDIDA ? motivo : null);
        n.setFechouEm(etapa == Etapa.FECHADO ? EventoService.agora().toLocalDate() : null);
        n.setMudouEm(Instant.now());
        negociacaoRepository.save(n);
        NegociacaoEtapa passagem = new NegociacaoEtapa();
        passagem.setNegociacao(n);
        passagem.setPessoa(autorizacao.usuarioAtual());
        passagem.setEtapa(etapa);
        passagem.setMotivo(n.getMotivo());
        etapaRepository.save(passagem);
    }

    private static void preencher(Negociacao n, NegociacaoRequest dados) {
        n.setTitulo(dados.titulo().trim());
        n.setContratante(Campos.limpar(dados.contratante()));
        n.setTelefone(Campos.limpar(dados.telefone()));
        n.setDia(Campos.data(dados.dia()));
        n.setValor(dados.valor());
        n.setProximoPasso(Campos.limpar(dados.proximoPasso()));
        if (!Objects.equals(n.getProximoEm(), dados.proximoEm())) n.setAvisadoEm(null);
        n.setProximoEm(Campos.data(dados.proximoEm()));
        n.setAnotacoes(Campos.limpar(dados.anotacoes()));
    }

    // Nome e telefone do contratante ficam de fora: o histórico dura mais que o cartão
    private static Map<String, String> campos(Negociacao n) {
        return HistoricoService.campos("nome", n.getTitulo(), "etapa", n.getEtapa(), "motivo", n.getMotivo(), "data", n.getDia(), "valor", n.getValor(), "proximoPasso", n.getProximoPasso(), "proximoEm", n.getProximoEm());
    }

    private Negociacao carregar(Long id) {
        return exigir(negociacaoRepository.findById(id));
    }

    private Negociacao exigir(Optional<Negociacao> achada) {
        Negociacao negociacao = achada.orElseThrow(() -> ApiException.naoEncontrado("Negociação não encontrada."));
        autorizacao.exigirModulo(negociacao.getBanda().getId(), MODULO);
        return negociacao;
    }
}
