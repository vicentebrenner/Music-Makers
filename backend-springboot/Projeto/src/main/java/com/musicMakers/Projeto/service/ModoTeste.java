package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Cada admin tem a sua Banda de Teste e escolhe se é gestor ou músico nela. As bandas de verdade não mudam.
@Service
@RequiredArgsConstructor
public class ModoTeste {

    // papel vazio: desligado
    public record Estado(String papel, Long bandaId) {
    }

    private final JdbcTemplate banco;
    private final AutorizacaoService autorizacao;
    private final AdminService admin;
    private final Demonstracao demonstracao;

    @Transactional(readOnly = true)
    public Estado estado() {
        return estado(exigirAdmin());
    }

    @Transactional
    public Estado trocar(String papel) {
        long eu = exigirAdmin();
        Long banda = estado(eu).bandaId();
        assumir(eu, banda == null ? demonstracao.criarTeste(eu) : banda, papel);
        return estado(eu);
    }

    @Transactional
    public Estado recomecar() {
        long eu = exigirAdmin();
        Estado atual = estado(eu);
        if (atual.bandaId() == null) throw ApiException.conflito("O modo de teste está desligado.");
        apagar(eu, atual.bandaId());
        assumir(eu, demonstracao.criarTeste(eu), atual.papel());
        return estado(eu);
    }

    @Transactional
    public void desligar() {
        long eu = exigirAdmin();
        Long banda = estado(eu).bandaId();
        if (banda != null) apagar(eu, banda);
    }

    private void apagar(long eu, long banda) {
        banco.update("UPDATE usuario SET tipo_usuario = (SELECT teste_tipo FROM banda WHERE id = ?) WHERE id = ?", banda, eu);
        demonstracao.apagarTeste(banda);
    }

    private void assumir(long eu, long banda, String papel) {
        boolean gestor = "GESTOR".equals(papel);
        banco.update("INSERT INTO membro_banda (usuario_id, banda_id, funcao, gestor) SELECT ?, ?, 'Percussão', false WHERE NOT EXISTS (SELECT 1 FROM membro_banda WHERE usuario_id = ? AND banda_id = ?)",
                eu, banda, eu, banda);
        // A banda nunca fica com dois donos: tira de todos antes de dar
        banco.update("UPDATE membro_banda SET dono = false, gestor = false, gestor_ate = NULL WHERE banda_id = ?", banda);
        int novo = banco.update("UPDATE membro_banda SET dono = true, gestor = true WHERE id = (SELECT min(id) FROM membro_banda WHERE banda_id = ? AND (usuario_id = ?) = ?)", banda, eu, gestor);
        if (novo == 0) throw ApiException.conflito("Só tem você na Banda de Teste. Toque em Recomeçar.");
        if (!gestor) {
            banco.update("""
                    INSERT INTO permissao_membro (membro_banda_id, modulo, permitido)
                    SELECT m.id, x, true FROM membro_banda m CROSS JOIN unnest(ARRAY['agenda', 'repertorio']) x
                    WHERE m.banda_id = ? AND m.usuario_id = ? AND NOT EXISTS (SELECT 1 FROM permissao_membro p WHERE p.membro_banda_id = m.id)""", banda, eu);
        }
        banco.update("UPDATE usuario SET tipo_usuario = ? WHERE id = ?", papel, eu);
    }

    private Estado estado(long eu) {
        return banco.query("SELECT b.id, coalesce(m.gestor, false) AS gestor FROM banda b LEFT JOIN membro_banda m ON m.banda_id = b.id AND m.usuario_id = b.teste_de WHERE b.teste_de = ?",
                (r, i) -> new Estado(r.getBoolean("gestor") ? "GESTOR" : "MUSICO", r.getLong("id")), eu).stream().findFirst().orElse(new Estado(null, null));
    }

    private long exigirAdmin() {
        var usuario = autorizacao.usuarioAtual();
        if (!admin.ligada() || !admin.ehAdmin(usuario.getEmail())) throw ApiException.naoEncontrado("Endereço não encontrado.");
        return usuario.getId();
    }
}
