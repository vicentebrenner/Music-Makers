package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.domain.dto.ArquivoResponse;
import com.musicMakers.Projeto.domain.dto.MusicaAchadaResponse;
import com.musicMakers.Projeto.domain.dto.MusicaResponse;
import com.musicMakers.Projeto.repository.ArquivoRepository;
import java.util.stream.Collectors;
import java.util.Map;
import java.util.Set;
import java.util.HashSet;
import java.util.Collections;
import com.musicMakers.Projeto.domain.dto.MusicaRequest;
import com.musicMakers.Projeto.domain.dto.MusicaUpdateDTO;
import com.musicMakers.Projeto.domain.entity.Arquivo;
import com.musicMakers.Projeto.domain.entity.Musica;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.MusicaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.security.LimiteTentativas;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MusicaService {

    private static final String MODULO = "repertorio";
    // Longe do uso de qualquer banda: só impede uma conta de encher o banco sozinha
    private static final int POR_BANDA = 3_000;

    private final MusicaRepository musicaRepository;
    private final ArquivoRepository arquivoRepository;
    private final BandaRepository bandaRepository;
    private final PerfilMusicoRepository perfilRepository;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;
    private final Deezer deezer;
    private final LimiteTentativas limite;

    @Transactional(readOnly = true)
    public List<MusicaResponse> listar(Long bandaId) {
        autorizacao.exigirModulo(bandaId, MODULO);
        return montar(musicaRepository.findByBandaIdOrderByNome(bandaId));
    }

    List<MusicaResponse> montar(List<Musica> musicas) {
        if (musicas.isEmpty()) return List.of();
        Set<String> meus = meusInstrumentos(musicas.getFirst().getBanda().getId());
        Map<Long, List<ArquivoResponse>> arquivos = arquivoRepository.findByMusicaIdInAndProntoTrueOrderById(musicas.stream().map(Musica::getId).toList()).stream()
                .collect(Collectors.groupingBy(a -> a.getMusica().getId(), Collectors.mapping(a -> ArquivoResponse.de(a, ehMeu(a, meus)), Collectors.toList())));
        return musicas.stream().map(m -> MusicaResponse.de(m, arquivos.getOrDefault(m.getId(), List.of()))).toList();
    }

    private static boolean ehMeu(Arquivo arquivo, Set<String> meus) {
        return arquivo.getInstrumento() == null || !Collections.disjoint(Campos.partes(arquivo.getInstrumento()), meus);
    }

    // O que a pessoa marcou no perfil e a função dela nesta banda.
    private Set<String> meusInstrumentos(Long bandaId) {
        PerfilMusico perfil = perfilRepository.findByUsuarioId(autorizacao.usuarioAtual().getId());
        Set<String> meus = new HashSet<>(Campos.partes(autorizacao.exigirMembro(bandaId).getFuncao()));
        if (perfil != null) meus.addAll(Campos.partes(perfil.getInstrumentosPrincipais()));
        return meus;
    }

    public List<MusicaAchadaResponse> procurar(String nome) {
        limite.registrarBusca(autorizacao.usuarioAtual().getId());
        return nome.trim().length() < 3 || nome.length() > 255 ? List.of() : deezer.buscar(nome);
    }

    public int andamento(long id) {
        limite.registrarBusca(autorizacao.usuarioAtual().getId());
        return deezer.andamento(id);
    }

    @Transactional
    public MusicaResponse adicionar(Long bandaId, MusicaRequest dados) {
        autorizacao.exigirModulo(bandaId, MODULO);
        if (musicaRepository.countByBandaId(bandaId) >= POR_BANDA) throw ApiException.conflito("A banda já tem 3 mil músicas. Exclua as antigas para adicionar outra.");
        Musica musica = new Musica();
        musica.setBanda(bandaRepository.getReferenceById(bandaId));
        musica.setNome(dados.nome().trim());
        musica.setOrigem(dados.origem());
        musica.setStatus(dados.status() == null ? "NOVA" : dados.status());
        preencher(musica, dados.tom(), dados.bpm(), dados.duracao(), dados.link(), dados.capa(), dados.letra());
        musicaRepository.save(musica);
        historico.registrar(Tipo.MUSICA_CRIADA, musica.getBanda(), musica.getNome(), Map.of(), campos(musica));
        return montar(List.of(musica)).getFirst();
    }

    @Transactional
    public MusicaResponse atualizar(Long id, MusicaUpdateDTO dados) {
        Musica musica = carregar(id);
        var antes = campos(musica);
        int versao = MusicaResponse.versao(musica);
        Campos.seInformado(dados.nome(), n -> musica.setNome(n.trim()));
        Campos.seInformado(dados.origem(), musica::setOrigem);
        Campos.seInformado(dados.status(), musica::setStatus);
        preencher(musica, dados.tom(), dados.bpm(), dados.duracao(), dados.link(), dados.capa(), dados.letra());
        Campos.exigirVersao(dados.versao(), versao, MusicaResponse.versao(musica));
        historico.registrar(Tipo.MUSICA_MUDADA, musica.getBanda(), musica.getNome(), antes, campos(musica));
        return montar(List.of(musica)).getFirst();
    }

    @Transactional
    public void excluir(Long id) {
        Musica musica = carregar(id);
        historico.registrar(Tipo.MUSICA_EXCLUIDA, musica.getBanda(), musica.getNome(), campos(musica), Map.of());
        musicaRepository.delete(musica);
    }

    private static Map<String, String> campos(Musica m) {
        return HistoricoService.campos("nome", m.getNome(), "artista", m.getOrigem(), "situacaoMusica", m.getStatus(), "tom", m.getTom(), "bpm", m.getBpm(),
                "duracao", m.getDuracao(), "link", m.getLink(), "letra", m.getLetra());
    }

    private static void preencher(Musica musica, String tom, Integer bpm, Integer duracao, String link, String capa, String letra) {
        Campos.seInformado(tom, v -> musica.setTom(v.isBlank() ? null : v.trim()));
        Campos.seInformado(bpm, v -> musica.setBpm(v == 0 ? null : v));
        Campos.seInformado(duracao, v -> musica.setDuracao(v == 0 ? null : v));
        Campos.seInformado(link, v -> musica.setLink(v.isBlank() ? null : v));
        Campos.seInformado(capa, v -> musica.setCapa(v.isBlank() ? null : v));
        Campos.seInformado(letra, v -> musica.setLetra(v.isBlank() ? null : v));
    }

    private Musica carregar(Long id) {
        Musica musica = musicaRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Música não encontrada."));
        autorizacao.exigirModulo(musica.getBanda().getId(), MODULO);
        return musica;
    }
}
