package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.domain.dto.ArquivoResponse;
import com.musicMakers.Projeto.domain.dto.FinanceiroResponse;
import com.musicMakers.Projeto.domain.dto.MesCaixaResponse;
import com.musicMakers.Projeto.repository.EventoRepository;
import com.musicMakers.Projeto.repository.ArquivoRepository;
import java.util.stream.Collectors;
import java.util.Map;
import java.util.Optional;
import com.musicMakers.Projeto.domain.dto.FinanceiroRequest;
import com.musicMakers.Projeto.domain.dto.FinanceiroUpdateDTO;
import com.musicMakers.Projeto.domain.entity.Evento;
import com.musicMakers.Projeto.domain.entity.Financeiro;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.FinanceiroRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FinanceiroService {

    private static final String MODULO = "financeiro";
    // Longe do uso de qualquer banda: só impede uma conta de encher o banco sozinha
    private static final int POR_BANDA = 10_000;
    private static final int MESES = 6;

    private final FinanceiroRepository financeiroRepository;
    private final EventoRepository eventoRepository;
    private final ArquivoRepository arquivoRepository;
    private final BandaRepository bandaRepository;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;

    @Transactional(readOnly = true)
    public List<FinanceiroResponse> listar(Long bandaId, LocalDate de, LocalDate ate) {
        autorizacao.exigirModulo(bandaId, MODULO);
        return montar(financeiroRepository.findByBandaIdAndDataTransacaoBetweenOrderByDataTransacaoDescIdDesc(bandaId,
                de == null ? LocalDate.of(1900, 1, 1) : de, ate == null ? LocalDate.of(9999, 1, 1) : ate));
    }

    // Só os meses que tiveram movimento, contando o atual.
    @Transactional(readOnly = true)
    public List<MesCaixaResponse> porMes(Long bandaId) {
        autorizacao.exigirModulo(bandaId, MODULO);
        LocalDate fim = EventoService.agora().toLocalDate().withDayOfMonth(1).plusMonths(1);
        return financeiroRepository.porMes(bandaId, fim.minusMonths(MESES), fim);
    }

    @Transactional
    public FinanceiroResponse adicionar(Long bandaId, FinanceiroRequest dados) {
        autorizacao.exigirModulo(bandaId, MODULO);
        // A resposta se perdeu e a pessoa tentou de novo, talvez já com outro valor
        var salvo = dados.pedido() == null ? Optional.<Financeiro>empty() : financeiroRepository.findByBandaIdAndPedido(bandaId, dados.pedido());
        if (salvo.isPresent()) {
            return atualizar(salvo.get().getId(), new FinanceiroUpdateDTO(dados.tipo(), dados.descricao(), dados.valor(), dados.dataTransacao(), dados.categoria(), dados.status(), dados.eventoId()));
        }
        if (financeiroRepository.countByBandaId(bandaId) >= POR_BANDA) throw ApiException.conflito("A banda já tem 10 mil lançamentos. Exclua os antigos para adicionar outro.");
        Financeiro lancamento = new Financeiro();
        lancamento.setPedido(dados.pedido());
        lancamento.setBanda(bandaRepository.getReferenceById(bandaId));
        lancamento.setTipo(dados.tipo());
        lancamento.setDescricao(dados.descricao());
        lancamento.setValor(dados.valor());
        lancamento.setDataTransacao(dados.dataTransacao() == null ? LocalDate.now() : Campos.data(dados.dataTransacao()));
        lancamento.setCategoria(dados.categoria() == null || dados.categoria().isBlank() ? "Outros" : dados.categoria());
        lancamento.setStatus(dados.status() == null ? "PAGO" : dados.status());
        ligarAoEvento(lancamento, dados.eventoId());
        financeiroRepository.save(lancamento);
        registrar(Tipo.LANCAMENTO_CRIADO, lancamento, Map.of(), campos(lancamento));
        return montar(List.of(lancamento)).getFirst();
    }

    @Transactional
    public FinanceiroResponse atualizar(Long id, FinanceiroUpdateDTO dados) {
        Financeiro lancamento = carregar(id);
        var antes = campos(lancamento);
        Campos.seInformado(dados.tipo(), lancamento::setTipo);
        Campos.seInformado(dados.descricao(), lancamento::setDescricao);
        Campos.seInformado(dados.valor(), lancamento::setValor);
        Campos.seInformado(Campos.data(dados.dataTransacao()), lancamento::setDataTransacao);
        Campos.seInformado(dados.categoria(), lancamento::setCategoria);
        Campos.seInformado(dados.status(), lancamento::setStatus);
        ligarAoEvento(lancamento, dados.eventoId());
        registrar(Tipo.LANCAMENTO_MUDADO, lancamento, antes, campos(lancamento));
        return montar(List.of(lancamento)).getFirst();
    }

    @Transactional
    public void excluir(Long id) {
        Financeiro lancamento = carregar(id);
        registrar(Tipo.LANCAMENTO_EXCLUIDO, lancamento, campos(lancamento), Map.of());
        financeiroRepository.delete(lancamento);
    }

    // O show mudou de dia: o que ia ser pago nele vai junto. O combinado para outro dia fica.
    void remarcar(List<Evento> shows, long dias) {
        for (Financeiro f : financeiroRepository.pendentes(shows.stream().map(Evento::getId).toList())) {
            if (!f.getEvento().getInicio().toLocalDate().equals(f.getDataTransacao())) continue;
            var antes = campos(f);
            f.setDataTransacao(f.getDataTransacao().plusDays(dias));
            registrar(Tipo.LANCAMENTO_MUDADO, f, antes, campos(f));
        }
    }

    private void registrar(Tipo tipo, Financeiro lancamento, Map<String, String> antes, Map<String, String> depois) {
        historico.daPessoa(tipo, lancamento.getBanda(), lancamento.getPessoa(), nome(lancamento), antes, depois);
    }

    // Na parte de cachê a descrição é o nome da pessoa, que já vai à parte.
    static String nome(Financeiro l) {
        return l.getPessoa() != null || Campos.limpar(l.getDescricao()) == null ? l.getCategoria() : l.getDescricao();
    }

    private static Map<String, String> campos(Financeiro l) {
        return HistoricoService.campos("tipoLancamento", l.getTipo(), "descricao", l.getPessoa() == null ? l.getDescricao() : null, "valor", l.getValor(),
                "data", l.getDataTransacao(), "categoria", l.getCategoria(), "situacaoLancamento", l.getStatus(),
                "evento", l.getEvento() == null ? null : HistoricoService.nome(l.getEvento()));
    }

    private void ligarAoEvento(Financeiro lancamento, Long eventoId) {
        if (eventoId == null) return;
        lancamento.setEvento(eventoId == 0 ? null : eventoRepository.findById(eventoId)
                .filter(e -> e.getBanda().getId().equals(lancamento.getBanda().getId()))
                .orElseThrow(() -> ApiException.naoEncontrado("Compromisso não encontrado.")));
    }

    private List<FinanceiroResponse> montar(List<Financeiro> lancamentos) {
        Map<Long, List<ArquivoResponse>> arquivos = lancamentos.isEmpty() ? Map.of()
                : arquivoRepository.findByLancamentoIdInAndProntoTrueOrderById(lancamentos.stream().map(Financeiro::getId).toList()).stream()
                .collect(Collectors.groupingBy(a -> a.getLancamento().getId(), Collectors.mapping(ArquivoResponse::de, Collectors.toList())));
        return lancamentos.stream().map(f -> FinanceiroResponse.de(f, arquivos.getOrDefault(f.getId(), List.of()))).toList();
    }

    private Financeiro carregar(Long id) {
        Financeiro lancamento = financeiroRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Lançamento não encontrado."));
        autorizacao.exigirModulo(lancamento.getBanda().getId(), MODULO);
        return lancamento;
    }
}
