package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.domain.dto.ArquivoRequest;
import com.musicMakers.Projeto.domain.dto.ArquivoResponse;
import com.musicMakers.Projeto.domain.dto.LinkArquivoResponse;
import com.musicMakers.Projeto.domain.entity.Arquivo;
import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.ArquivoRepository;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.EventoRepository;
import com.musicMakers.Projeto.repository.FinanceiroRepository;
import com.musicMakers.Projeto.repository.MusicaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

// Partituras seguem o módulo repertório; comprovantes, o financeiro. Quem toca abre o que está em um setlist da banda. O arquivo vai direto do navegador para o armazenamento.
@Service
@RequiredArgsConstructor
public class ArquivoService {

    private static final Map<String, String> EXTENSOES = Map.of("application/pdf", "pdf", "image/jpeg", "jpg", "image/png", "png", "image/webp", "webp");
    private static final Map<String, String> AUDIOS = Map.of("audio/mpeg", "mp3", "audio/mp4", "m4a", "audio/wav", "wav",
            "audio/ogg", "ogg", "audio/flac", "flac", "audio/aac", "aac");
    // Áudio vai até 15 MB; o resto, até 10
    private static final long MAXIMO = 10L * 1024 * 1024;
    // Os exemplos da demonstração já vêm com o site, fora do armazenamento.
    static final String DEMONSTRACAO = "/demo/";
    private static final int POR_DONO = 20;
    private static final long POR_DONO_DE_BANDA = 200L * 1024 * 1024;

    private final ArquivoRepository arquivoRepository;
    private final MusicaRepository musicaRepository;
    private final FinanceiroRepository financeiroRepository;
    private final BandaRepository bandaRepository;
    private final EventoRepository eventoRepository;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;
    private final Armazenamento armazenamento;

    @Transactional
    public LinkArquivoResponse criar(ArquivoRequest dados) {
        boolean audio = dados.tipo() == Arquivo.Tipo.AUDIO;
        String extensao = (audio ? AUDIOS : EXTENSOES).get(dados.formato());
        if (extensao == null) throw ApiException.invalido(audio ? "Envie um áudio em MP3, M4A, WAV, OGG, FLAC ou AAC." : "Envie um PDF ou uma imagem.");
        if (!audio && dados.tamanho() > MAXIMO) throw ApiException.invalido("O arquivo pode ter até 10 MB.");
        Arquivo arquivo = new Arquivo();
        if (dados.tipo() == Arquivo.Tipo.COMPROVANTE) {
            arquivo.setLancamento(financeiroRepository.findById(dados.donoId()).orElseThrow(() -> ApiException.naoEncontrado("Lançamento não encontrado.")));
            arquivo.setBanda(arquivo.getLancamento().getBanda());
        } else {
            arquivo.setMusica(musicaRepository.findById(dados.donoId()).orElseThrow(() -> ApiException.naoEncontrado("Música não encontrada.")));
            arquivo.setBanda(arquivo.getMusica().getBanda());
        }
        exigirAcesso(arquivo);

        Banda banda = bandaRepository.travar(arquivo.getBanda().getId());
        long quantos = arquivo.getMusica() == null ? arquivoRepository.countByLancamentoId(dados.donoId()) : arquivoRepository.countByMusicaId(dados.donoId());
        if (quantos >= POR_DONO) throw ApiException.conflito("O limite de 20 arquivos foi atingido. Exclua um para enviar outro.");
        if (arquivoRepository.espacoUsado(banda.getId()) + dados.tamanho() > POR_DONO_DE_BANDA) {
            throw ApiException.conflito("O limite de 200 MB de arquivos foi atingido. Ele vale para todas as bandas do mesmo dono. Exclua um arquivo para enviar outro.");
        }
        arquivo.setTipo(dados.tipo());
        arquivo.setNome(dados.nome().trim());
        if (arquivo.getMusica() != null) arquivo.setInstrumento(Campos.limpar(dados.instrumento()));
        arquivo.setChave(UUID.randomUUID() + "/" + nomeSimples(dados.nome()) + "." + extensao);
        arquivo.setFormato(dados.formato());
        arquivo.setTamanho(dados.tamanho());
        arquivo.setCriadoEm(LocalDateTime.now());
        String url = armazenamento.linkDeEnvio(arquivo.getChave(), arquivo.getFormato(), arquivo.getTamanho());
        return new LinkArquivoResponse(arquivoRepository.save(arquivo).getId(), url);
    }

    @Transactional
    public ArquivoResponse confirmar(Long id) {
        Arquivo arquivo = carregar(id);
        if (!arquivo.isPronto()) {
            byte[] inicio = armazenamento.inicio(arquivo.getChave(), arquivo.getTamanho());
            if (!conteudoConfere(arquivo.getFormato(), inicio)) throw ApiException.invalido("O arquivo não foi enviado por completo ou o formato não confere.");
            arquivo.setPronto(true);
            registrar(arquivo, Tipo.ARQUIVO_ENVIADO, Tipo.COMPROVANTE_ENVIADO);
        }
        return ArquivoResponse.de(arquivo);
    }

    @Transactional(readOnly = true)
    public LinkArquivoResponse abrir(Long id) {
        Arquivo arquivo = buscar(id);
        if (arquivo.getMusica() != null && eventoRepository.temNoSetlist(arquivo.getMusica().getId())) autorizacao.exigirMembro(arquivo.getBanda().getId());
        else exigirAcesso(arquivo);
        if (!arquivo.isPronto()) throw ApiException.naoEncontrado("Arquivo não encontrado.");
        String chave = arquivo.getChave();
        return new LinkArquivoResponse(id, chave.startsWith(DEMONSTRACAO) ? chave : armazenamento.linkDeLeitura(chave));
    }

    @Transactional
    public void excluir(Long id) {
        Arquivo arquivo = carregar(id);
        if (arquivo.isPronto()) registrar(arquivo, Tipo.ARQUIVO_EXCLUIDO, Tipo.COMPROVANTE_EXCLUIDO);
        arquivo.setMusica(null);
        arquivo.setLancamento(null);
    }

    private void registrar(Arquivo arquivo, Tipo daMusica, Tipo doLancamento) {
        boolean partitura = arquivo.getMusica() != null;
        historico.registrar(partitura ? daMusica : doLancamento, arquivo.getBanda(),
                partitura ? arquivo.getMusica().getNome() : FinanceiroService.nome(arquivo.getLancamento()), Map.of(),
                HistoricoService.campos("arquivo", arquivo.getNome(), "instrumento", arquivo.getInstrumento()));
    }

    // Apagar uma música, um lançamento ou a banda só solta o arquivo. Quem apaga de verdade é daqui.
    @Scheduled(fixedDelayString = "PT1H", initialDelayString = "PT2M")
    public void limpar() {
        if (!armazenamento.ligado()) return;
        for (Arquivo arquivo : arquivoRepository.soltos(LocalDateTime.now().minusHours(1))) {
            if (arquivo.getChave().startsWith(DEMONSTRACAO) || armazenamento.apagar(arquivo.getChave())) arquivoRepository.deleteById(arquivo.getId());
        }
    }

    private Arquivo buscar(Long id) {
        return arquivoRepository.findById(id).filter(a -> a.getMusica() != null || a.getLancamento() != null)
                .orElseThrow(() -> ApiException.naoEncontrado("Arquivo não encontrado."));
    }

    private Arquivo carregar(Long id) {
        Arquivo arquivo = buscar(id);
        exigirAcesso(arquivo);
        return arquivo;
    }

    private void exigirAcesso(Arquivo arquivo) {
        autorizacao.exigirModulo(arquivo.getBanda().getId(), arquivo.getMusica() == null ? "financeiro" : "repertorio");
    }

    private static boolean conteudoConfere(String formato, byte[] inicio) {
        String texto = new String(inicio, StandardCharsets.ISO_8859_1);
        return switch (formato) {
            case "application/pdf" -> texto.startsWith("%PDF-");
            case "image/jpeg" -> texto.startsWith("\u00ff\u00d8\u00ff");
            case "audio/mpeg" -> texto.startsWith("ID3") || inicio.length > 1 && (inicio[0] & 0xFF) == 0xFF && (inicio[1] & 0xE0) == 0xE0;
            case "audio/wav" -> texto.startsWith("RIFF") && texto.startsWith("WAVE", 8);
            case "audio/ogg" -> texto.startsWith("OggS");
            case "audio/flac" -> texto.startsWith("fLaC") || texto.startsWith("ID3");
            case "audio/aac" -> texto.startsWith("ADIF") || texto.startsWith("ID3") || inicio.length > 1 && (inicio[0] & 0xFF) == 0xFF && (inicio[1] & 0xF6) == 0xF0;
            case "audio/mp4" -> texto.startsWith("ftyp", 4);
            case "image/png" -> texto.startsWith("\u0089PNG");
            default -> texto.startsWith("RIFF") && texto.endsWith("WEBP");
        };
    }

    private static String nomeSimples(String nome) {
        String simples = Normalizer.normalize(nome.replaceFirst("\\.[^.]*$", ""), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replaceAll("[^A-Za-z0-9]+", "-").replaceAll("^-|-$", "");
        return simples.isEmpty() ? "arquivo" : simples.substring(0, Math.min(simples.length(), 80));
    }
}
