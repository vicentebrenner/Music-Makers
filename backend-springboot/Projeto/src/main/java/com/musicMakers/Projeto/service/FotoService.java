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
        jaEscolheu(autorizacao.usuarioAtual().getId());
    }

    @Transactional
    public void tirarMinha() {
        trocar("usuario", autorizacao.usuarioAtual().getId(), null);
        jaEscolheu(autorizacao.usuarioAtual().getId());
    }

    @Transactional
    public String copiarDoGoogle(Long usuarioId, byte[] foto) {
        if (!ehJpeg(foto)) return null;
        jaEscolheu(usuarioId);
        return trocar("usuario", usuarioId, foto);
    }

    private void jaEscolheu(Long usuarioId) {
        banco.update("UPDATE usuario SET foto_do_google = TRUE WHERE id = ?", usuarioId);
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
    String trocar(String dono, Long id, byte[] foto) {
        String chave = foto == null ? null : UUID.randomUUID().toString();
        banco.update("UPDATE " + dono + " SET foto = ? WHERE id = ?", chave, id);
        banco.update("DELETE FROM foto WHERE " + dono + "_id = ?", id);
        if (foto != null) banco.update("INSERT INTO foto (chave, " + dono + "_id, conteudo) VALUES (?, ?, ?)", chave, id, foto);
        return chave;
    }

    private static byte[] ler(InputStream entrada) throws IOException {
        byte[] foto = entrada.readNBytes(MAXIMO + 1);
        if (foto.length > MAXIMO) throw ApiException.invalido("A foto ficou grande demais. Escolha outra.");
        if (!ehJpeg(foto)) throw ApiException.invalido("Envie uma imagem.");
        return foto;
    }

    private static boolean ehJpeg(byte[] foto) {
        return foto.length > 3 && foto[0] == (byte) 0xFF && foto[1] == (byte) 0xD8 && foto[2] == (byte) 0xFF;
    }
}
