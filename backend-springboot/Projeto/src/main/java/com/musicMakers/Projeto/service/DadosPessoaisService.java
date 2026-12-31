package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Tudo o que o app guarda sobre a pessoa, menos senha e códigos de acesso.
@Service
@RequiredArgsConstructor
public class DadosPessoaisService {

    private static final Map<String, String> CONSULTAS = new LinkedHashMap<>();

    static {
        CONSULTAS.put("conta", "SELECT nome, email, username, tipo_usuario, email_verificado, suspensa, termos_aceitos_em, idioma, emails_desligados, foto, data_cadastro FROM usuario WHERE id = ?");
        CONSULTAS.put("perfilMusico", "SELECT * FROM perfil_musico WHERE usuario_id = ?");
        CONSULTAS.put("bandas", "SELECT b.nome AS banda, m.funcao, m.gestor FROM membro_banda m JOIN banda b ON b.id = m.banda_id WHERE m.usuario_id = ? ORDER BY m.id");
        CONSULTAS.put("presencas", """
                SELECT b.nome AS banda, e.tipo, e.titulo, e.inicio, p.resposta FROM presenca p
                JOIN membro_banda m ON m.id = p.membro_banda_id JOIN evento e ON e.id = p.evento_id JOIN banda b ON b.id = e.banda_id
                WHERE m.usuario_id = ? ORDER BY e.inicio""");
        CONSULTAS.put("cache", """
                SELECT b.nome AS banda, f.valor, f.status, f.data_transacao FROM financeiro f JOIN banda b ON b.id = f.banda_id
                WHERE f.pessoa_id = ? ORDER BY f.data_transacao""");
        CONSULTAS.put("candidaturas", """
                SELECT b.nome AS banda, v.titulo AS vaga, c.status, c.mensagem, c.data_candidatura FROM candidatura c
                JOIN perfil_musico p ON p.id = c.perfil_musico_id JOIN vaga v ON v.id = c.vaga_id JOIN banda b ON b.id = v.banda_id
                WHERE p.usuario_id = ? ORDER BY c.id""");
        CONSULTAS.put("convites", """
                SELECT b.nome AS banda, c.status, c.data_envio, c.data_resposta FROM convite_banda c JOIN banda b ON b.id = c.banda_id
                WHERE c.usuario_convidado_id = ? ORDER BY c.id""");
        CONSULTAS.put("historico", """
                SELECT b.nome AS banda, h.tipo, h.item, h.criado_em FROM historico h JOIN banda b ON b.id = h.banda_id
                WHERE h.pessoa_id = ? ORDER BY h.id""");
        CONSULTAS.put("negociacoes", """
                SELECT b.nome AS banda, n.titulo, e.etapa, e.criado_em FROM negociacao_etapa e JOIN negociacao n ON n.id = e.negociacao_id JOIN banda b ON b.id = n.banda_id
                WHERE e.pessoa_id = ? ORDER BY e.id""");
        CONSULTAS.put("acessos", "SELECT dia, celular, instalado FROM acesso WHERE usuario_id = ? ORDER BY dia");
        CONSULTAS.put("bloqueios", """
                SELECT coalesce(p.nome, b.nome) AS nome, x.criado_em FROM bloqueio x LEFT JOIN usuario p ON p.id = x.pessoa_id
                LEFT JOIN banda b ON b.id = x.banda_id WHERE x.usuario_id = ? ORDER BY x.id""");
        CONSULTAS.put("denuncias", "SELECT tipo, motivo, detalhe, criada_em FROM denuncia WHERE usuario_id = ? ORDER BY id");
        CONSULTAS.put("feedbacks", "SELECT nota, texto, criado_em FROM feedback WHERE usuario_id = ? ORDER BY id");
        CONSULTAS.put("sessoes", "SELECT criada_em, expira_em FROM sessao WHERE usuario_id = ? ORDER BY id");
    }

    private final JdbcTemplate banco;
    private final AutorizacaoService autorizacao;

    @Transactional(readOnly = true)
    public Map<String, List<Map<String, Object>>> exportar() {
        Long id = autorizacao.usuarioAtual().getId();
        var dados = new LinkedHashMap<String, List<Map<String, Object>>>();
        CONSULTAS.forEach((parte, sql) -> {
            var linhas = banco.queryForList(sql, id);
            linhas.forEach(linha -> linha.keySet().removeAll(List.of("id", "usuario_id")));
            dados.put(parte, linhas);
        });
        return dados;
    }
}
