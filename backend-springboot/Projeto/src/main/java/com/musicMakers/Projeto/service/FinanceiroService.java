package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.FinanceiroRequest;
import com.musicMakers.Projeto.domain.dto.FinanceiroUpdateDTO;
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

    private final FinanceiroRepository financeiroRepository;
    private final BandaRepository bandaRepository;
    private final AutorizacaoService autorizacao;

    public List<Financeiro> listar(Long bandaId) {
        autorizacao.exigirModulo(bandaId, MODULO);
        return financeiroRepository.findByBandaIdOrderByDataTransacaoDescIdDesc(bandaId);
    }

    @Transactional
    public Financeiro adicionar(Long bandaId, FinanceiroRequest dados) {
        autorizacao.exigirModulo(bandaId, MODULO);
        Financeiro lancamento = new Financeiro();
        lancamento.setBanda(bandaRepository.getReferenceById(bandaId));
        lancamento.setTipo(dados.tipo());
        lancamento.setDescricao(dados.descricao());
        lancamento.setValor(dados.valor());
        lancamento.setDataTransacao(dados.dataTransacao() == null ? LocalDate.now() : dados.dataTransacao());
        lancamento.setCategoria(dados.categoria() == null || dados.categoria().isBlank() ? "Outros" : dados.categoria());
        lancamento.setStatus(dados.status() == null ? "PAGO" : dados.status());
        return financeiroRepository.save(lancamento);
    }

    @Transactional
    public Financeiro atualizar(Long id, FinanceiroUpdateDTO dados) {
        Financeiro lancamento = carregar(id);
        Campos.seInformado(dados.tipo(), lancamento::setTipo);
        Campos.seInformado(dados.descricao(), lancamento::setDescricao);
        Campos.seInformado(dados.valor(), lancamento::setValor);
        Campos.seInformado(dados.dataTransacao(), lancamento::setDataTransacao);
        Campos.seInformado(dados.categoria(), lancamento::setCategoria);
        Campos.seInformado(dados.status(), lancamento::setStatus);
        return lancamento;
    }

    @Transactional
    public void excluir(Long id) {
        financeiroRepository.delete(carregar(id));
    }

    private Financeiro carregar(Long id) {
        Financeiro lancamento = financeiroRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Lançamento não encontrado."));
        autorizacao.exigirModulo(lancamento.getBanda().getId(), MODULO);
        return lancamento;
    }
}
