package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.MusicaRequest;
import com.musicMakers.Projeto.domain.dto.MusicaUpdateDTO;
import com.musicMakers.Projeto.domain.entity.Musica;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.MusicaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MusicaService {

    private static final String MODULO = "repertorio";

    private final MusicaRepository musicaRepository;
    private final BandaRepository bandaRepository;
    private final AutorizacaoService autorizacao;

    public List<Musica> listar(Long bandaId) {
        autorizacao.exigirModulo(bandaId, MODULO);
        return musicaRepository.findByBandaIdOrderByNome(bandaId);
    }

    @Transactional
    public Musica adicionar(Long bandaId, MusicaRequest dados) {
        autorizacao.exigirModulo(bandaId, MODULO);
        Musica musica = new Musica();
        musica.setBanda(bandaRepository.getReferenceById(bandaId));
        musica.setNome(dados.nome());
        musica.setOrigem(dados.origem());
        musica.setPartituraUrl(dados.partituraUrl());
        musica.setStatus(dados.status() == null ? "NOVA" : dados.status());
        return musicaRepository.save(musica);
    }

    @Transactional
    public Musica atualizar(Long id, MusicaUpdateDTO dados) {
        Musica musica = carregar(id);
        Campos.seInformado(dados.nome(), musica::setNome);
        Campos.seInformado(dados.origem(), musica::setOrigem);
        Campos.seInformado(dados.status(), musica::setStatus);
        Campos.seInformado(dados.partituraUrl(), musica::setPartituraUrl);
        return musica;
    }

    @Transactional
    public void excluir(Long id) {
        musicaRepository.delete(carregar(id));
    }

    private Musica carregar(Long id) {
        Musica musica = musicaRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Música não encontrada."));
        autorizacao.exigirModulo(musica.getBanda().getId(), MODULO);
        return musica;
    }
}
