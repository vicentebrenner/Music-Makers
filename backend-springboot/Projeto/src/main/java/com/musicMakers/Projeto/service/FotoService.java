package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.repository.BandaRepository;
import java.util.Map;
import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.InputStream;
import java.util.UUID;

// O navegador já manda a foto cortada, em JPEG pequeno. Por isso ela cabe no banco, e o endereço não dá para adivinhar.
@Service
@RequiredArgsConstructor
public class FotoService {

    private static final int MAXIMO = 300 * 1024;

    private final JdbcTemplate banco;
    private final BandaRepository bandaRepository;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;

    @Transactional
    public void trocarMinha(InputStream foto) throws IOException {
        trocar("usuario", autorizacao.usuarioAtual().getId(), ler(foto));
    }

    @Transactional
    public void tirarMinha() {
        trocar("usuario", autorizacao.usuarioAtual().getId(), null);
    }

    @Transactional
    public void trocarDaBanda(Long bandaId, InputStream foto) throws IOException {
        autorizacao.exigirGestor(bandaId);
        trocar("banda", bandaId, ler(foto));
        historico.registrar(Tipo.FOTO_TROCADA, bandaRepository.getReferenceById(bandaId), null, Map.of(), Map.of());
    }

    @Transactional
    public void tirarDaBanda(Long bandaId) {
        autorizacao.exigirGestor(bandaId);
        trocar("banda", bandaId, null);
        historico.registrar(Tipo.FOTO_EXCLUIDA, bandaRepository.getReferenceById(bandaId), null, Map.of(), Map.of());
    }

    public byte[] abrir(String chave) {
        return banco.queryForList("SELECT conteudo FROM foto WHERE chave = ?", byte[].class, chave).stream().findFirst()
                .orElseThrow(() -> ApiException.naoEncontrado("Foto não encontrada."));
    }

    // A linha do dono trava primeiro: duas trocas ao mesmo tempo entram em fila.
    void trocar(String dono, Long id, byte[] foto) {
        String chave = foto == null ? null : UUID.randomUUID().toString();
        banco.update("UPDATE " + dono + " SET foto = ? WHERE id = ?", chave, id);
        banco.update("DELETE FROM foto WHERE " + dono + "_id = ?", id);
        if (foto != null) banco.update("INSERT INTO foto (chave, " + dono + "_id, conteudo) VALUES (?, ?, ?)", chave, id, foto);
    }

    private static byte[] ler(InputStream entrada) throws IOException {
        byte[] foto = entrada.readNBytes(MAXIMO + 1);
        if (foto.length > MAXIMO) throw ApiException.invalido("A foto ficou grande demais. Escolha outra.");
        if (foto.length < 3 || foto[0] != (byte) 0xFF || foto[1] != (byte) 0xD8 || foto[2] != (byte) 0xFF) {
            throw ApiException.invalido("Envie uma imagem.");
        }
        return foto;
    }
}
