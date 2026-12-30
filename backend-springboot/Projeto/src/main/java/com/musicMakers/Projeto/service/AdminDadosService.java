package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Historico.Tela;
import com.musicMakers.Projeto.service.AdminControleService.Publico;
import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.lang.management.ManagementFactory;
import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

// Só contagens e datas: valores do caixa, arquivos e textos das bandas não saem daqui. A demonstração fica fora das contas.
@Service
@RequiredArgsConstructor
public class AdminDadosService {

    private static final int POR_PAGINA = 50;
    private static final String BANDA_DE_VERDADE = """
            b.teste_de IS NULL AND NOT EXISTS (SELECT 1 FROM membro_banda m JOIN usuario u ON u.id = m.usuario_id WHERE m.banda_id = b.id AND u.demonstracao)""";

    // Os acessos e o histórico começaram em 27/12/2026: antes disso não dá para dizer que alguém parou
    @RequiredArgsConstructor
    public enum FiltroConta {
        TODAS("true"),
        NOVAS7("u.data_cadastro::date > h.dia - 7"),
        NOVAS30("u.data_cadastro::date > h.dia - 30"),
        PARADAS("coalesce(a.ultimo, greatest(u.data_cadastro::date, date '2026-12-27')) <= h.dia - 30"),
        SEM_CONFIRMAR("NOT u.email_verificado"),
        SEM_BANDA("NOT EXISTS (SELECT 1 FROM membro_banda m JOIN banda b ON b.id = m.banda_id WHERE m.usuario_id = u.id AND b.teste_de IS NULL)"),
        SUSPENSAS("u.suspensa"),
        GESTORES("u.tipo_usuario = 'GESTOR'"),
        MUSICOS("u.tipo_usuario = 'MUSICO'");

        private final String sql;
    }

    @RequiredArgsConstructor
    public enum OrdemConta {
        ACESSO("a.ultimo DESC NULLS LAST"), CADASTRO("u.data_cadastro DESC NULLS LAST"), NOME("lower(u.nome)");

        private final String sql;
    }

    @RequiredArgsConstructor
    public enum FiltroBanda {
        TODAS("true"),
        NOVAS30("b.criada_em > h.dia - 30"),
        PARADAS("greatest(m.ultima, b.criada_em, date '2026-12-27') <= h.dia - 30"),
        SO_UMA_PESSOA("(SELECT count(*) FROM membro_banda WHERE banda_id = b.id) < 2");

        private final String sql;
    }

    @RequiredArgsConstructor
    public enum OrdemBanda {
        MUDANCA("m.ultima DESC NULLS LAST"), CRIACAO("b.criada_em DESC NULLS LAST"), INTEGRANTES("integrantes DESC"), NOME("lower(b.nome)");

        private final String sql;
    }

    @RequiredArgsConstructor
    public enum FiltroPublico {
        TODOS("true"), MUSICOS("tipo = 'MUSICO'"), BANDAS("tipo = 'BANDA'"), VAGAS("tipo = 'VAGA'"), BLOQUEADOS("bloqueada");

        private final String sql;
    }

    public record Dia(LocalDate dia, int ativos, int novas) {
    }

    // Os que terminam em Antes são dos 30 dias anteriores aos últimos 30, para comparar
    // voltaram: das contas com mais de 7 dias (antigas), quantas abriram o app nos últimos 30
    public record Resumo(int contas, int semConfirmar, int bandas, int ativosHoje, int ativos7, int ativos30, int novas7, int novas30,
                         int antigas, int voltaram, int demonstracao30, int ativos30Antes, int novas30Antes, int bandas30, int demonstracao30Antes, List<Dia> dias) {
    }

    public record Pagina<T>(List<T> itens, boolean temMais) {
    }

    public record Conta(long id, String nome, String email, String tipo, boolean confirmada, boolean suspensa, boolean admin, LocalDateTime cadastro, LocalDate ultimoAcesso,
                        boolean celular, boolean computador, boolean instalado, List<String> bandas) {
    }

    public record Banda(long id, String nome, String cidade, String estado, Instant criadaEm, Instant ultimaMudanca,
                        int integrantes, int eventos, int musicas, int lancamentos, int vagas) {
    }

    public record Parte(Tela tela, int bandas, int mudancas30) {
    }

    public record Uso(int bandas, List<Parte> partes, int ativos30, int celular, int computador, int instalado) {
    }

    // Só o que qualquer pessoa já consegue ver, mais o que foi tirado do ar
    public record PaginaPublica(Publico tipo, long id, String nome, String detalhe, String caminho, boolean bloqueada) {
    }

    // Tamanhos em bytes
    public record Saude(int emailsHoje, int emailsMes, int falhasMes, long bancoTamanho, long arquivosTamanho, int arquivos, Instant ligadoDesde) {
    }

    private final JdbcTemplate banco;
    private final AdminService admin;

    public Resumo resumo() {
        LocalDate hoje = AcessoService.hoje();
        var dias = banco.query("""
                SELECT d::date AS dia, (SELECT count(DISTINCT usuario_id) FROM acesso a WHERE a.dia = d::date) AS ativos,
                       (SELECT count(*) FROM usuario u WHERE NOT u.demonstracao AND u.data_cadastro::date = d::date) AS novas
                FROM generate_series(?::date, ?::date, interval '1 day') d ORDER BY d""",
                (r, i) -> new Dia(r.getObject("dia", LocalDate.class), r.getInt("ativos"), r.getInt("novas")), hoje.minusDays(29), hoje);
        return banco.queryForObject("""
                WITH h AS (SELECT ?::date AS dia)
                SELECT count(*) AS contas, count(*) FILTER (WHERE NOT email_verificado) AS sem_confirmar,
                       count(*) FILTER (WHERE data_cadastro::date > h.dia - 7) AS novas7, count(*) FILTER (WHERE data_cadastro::date > h.dia - 30) AS novas30,
                       count(*) FILTER (WHERE data_cadastro::date > h.dia - 60 AND data_cadastro::date <= h.dia - 30) AS novas30_antes,
                       count(*) FILTER (WHERE data_cadastro::date <= h.dia - 7) AS antigas,
                       count(*) FILTER (WHERE data_cadastro::date <= h.dia - 7 AND EXISTS (SELECT 1 FROM acesso a WHERE a.usuario_id = u.id AND a.dia > h.dia - 30)) AS voltaram,
                       (SELECT count(*) FROM banda b WHERE %1$s) AS bandas,
                       (SELECT count(*) FROM banda b WHERE %1$s AND b.criada_em > (SELECT dia FROM h) - 30) AS bandas30,
                       (SELECT count(DISTINCT usuario_id) FROM acesso a WHERE a.dia > (SELECT dia FROM h) - 60 AND a.dia <= (SELECT dia FROM h) - 30) AS ativos30_antes,
                       (SELECT coalesce(sum(entradas), 0) FROM demonstracao_dia d WHERE d.dia > (SELECT dia FROM h) - 60 AND d.dia <= (SELECT dia FROM h) - 30) AS demonstracao30_antes,
                       (SELECT count(DISTINCT usuario_id) FROM acesso a WHERE a.dia > (SELECT dia FROM h) - 7) AS ativos7,
                       (SELECT count(DISTINCT usuario_id) FROM acesso a WHERE a.dia > (SELECT dia FROM h) - 30) AS ativos30,
                       (SELECT coalesce(sum(entradas), 0) FROM demonstracao_dia d WHERE d.dia > (SELECT dia FROM h) - 30) AS demonstracao30
                FROM usuario u CROSS JOIN h WHERE NOT u.demonstracao""".formatted(BANDA_DE_VERDADE),
                (r, i) -> new Resumo(r.getInt("contas"), r.getInt("sem_confirmar"), r.getInt("bandas"), dias.getLast().ativos(), r.getInt("ativos7"),
                        r.getInt("ativos30"), r.getInt("novas7"), r.getInt("novas30"), r.getInt("antigas"), r.getInt("voltaram"),
                        r.getInt("demonstracao30"), r.getInt("ativos30_antes"), r.getInt("novas30_antes"), r.getInt("bandas30"), r.getInt("demonstracao30_antes"), dias), hoje);
    }

    public Pagina<Conta> usuarios(String busca, FiltroConta filtro, OrdemConta ordem, int pagina) {
        return pagina(contas(busca.trim(), filtro, ordem, POR_PAGINA + 1, inicio(pagina)));
    }

    public List<Conta> todasAsContas() {
        return contas("", FiltroConta.TODAS, OrdemConta.ACESSO, Integer.MAX_VALUE, 0);
    }

    private List<Conta> contas(String busca, FiltroConta filtro, OrdemConta ordem, int limite, long pula) {
        return banco.query("""
                SELECT u.id, u.nome, u.email, u.tipo_usuario, u.email_verificado, u.suspensa, u.data_cadastro, a.*,
                       ARRAY(SELECT b.nome FROM membro_banda m JOIN banda b ON b.id = m.banda_id WHERE m.usuario_id = u.id AND b.teste_de IS NULL ORDER BY m.id) AS bandas
                FROM usuario u CROSS JOIN (SELECT ?::date AS dia) h CROSS JOIN LATERAL (SELECT max(dia) AS ultimo, bool_or(celular) AS celular, bool_or(NOT celular) AS computador,
                       bool_or(instalado) AS instalado FROM acesso WHERE usuario_id = u.id) a
                WHERE NOT u.demonstracao AND strpos(lower(concat_ws(' ', u.nome, u.email, u.username)), lower(?)) > 0 AND %s
                ORDER BY %s, u.id DESC LIMIT ? OFFSET ?""".formatted(filtro.sql, ordem.sql),
                (r, i) -> new Conta(r.getLong("id"), r.getString("nome"), r.getString("email"), r.getString("tipo_usuario"), r.getBoolean("email_verificado"),
                        r.getBoolean("suspensa"), admin.ehAdmin(r.getString("email")),
                        r.getObject("data_cadastro", LocalDateTime.class), r.getObject("ultimo", LocalDate.class),
                        r.getBoolean("celular"), r.getBoolean("computador"), r.getBoolean("instalado"), textos(r.getArray("bandas"))),
                AcessoService.hoje(), busca, limite, pula);
    }

    public Pagina<Banda> bandas(String busca, FiltroBanda filtro, OrdemBanda ordem, int pagina) {
        return pagina(banco.query("""
                SELECT b.id, b.nome, b.cidade, b.estado, b.criada_em, m.ultima,
                       (SELECT count(*) FROM membro_banda WHERE banda_id = b.id) AS integrantes, (SELECT count(*) FROM evento WHERE banda_id = b.id) AS eventos,
                       (SELECT count(*) FROM musica WHERE banda_id = b.id) AS musicas, (SELECT count(*) FROM financeiro WHERE banda_id = b.id) AS lancamentos,
                       (SELECT count(*) FROM vaga WHERE banda_id = b.id) AS vagas
                FROM banda b CROSS JOIN (SELECT ?::date AS dia) h CROSS JOIN LATERAL (SELECT max(criado_em) AS ultima FROM historico WHERE banda_id = b.id) m
                WHERE %s AND strpos(lower(concat_ws(' ', b.nome, b.cidade)), lower(?)) > 0 AND %s
                ORDER BY %s, b.id DESC LIMIT ? OFFSET ?""".formatted(BANDA_DE_VERDADE, filtro.sql, ordem.sql),
                (r, i) -> new Banda(r.getLong("id"), r.getString("nome"), r.getString("cidade"), r.getString("estado"), instante(r, "criada_em"), instante(r, "ultima"),
                        r.getInt("integrantes"), r.getInt("eventos"), r.getInt("musicas"), r.getInt("lancamentos"), r.getInt("vagas")),
                AcessoService.hoje(), busca.trim(), POR_PAGINA + 1, inicio(pagina)));
    }

    public Pagina<PaginaPublica> publicos(String busca, FiltroPublico filtro, int pagina) {
        return pagina(banco.query("""
                SELECT * FROM (
                    SELECT 'VAGA' AS tipo, v.id, v.titulo AS nome, b.nome AS detalhe, '/v/' || v.id AS caminho, v.bloqueada
                    FROM vaga v JOIN banda b ON b.id = v.banda_id
                    WHERE (v.bloqueada OR v.status = 'ABERTA' AND (v.data_limite IS NULL OR v.data_limite >= ?)) AND %1$s
                    UNION ALL
                    SELECT 'BANDA', b.id, b.nome, b.cidade, '/b/' || b.endereco, b.bloqueada FROM banda b WHERE (b.publica OR b.bloqueada) AND %1$s
                    UNION ALL
                    SELECT 'MUSICO', p.id, u.nome, p.cidade, '/m/' || u.username, p.bloqueado FROM perfil_musico p JOIN usuario u ON u.id = p.usuario_id
                    WHERE (p.publico AND NOT u.suspensa OR p.bloqueado) AND NOT u.demonstracao) x
                WHERE strpos(lower(concat_ws(' ', nome, detalhe)), lower(?)) > 0 AND %2$s
                ORDER BY bloqueada DESC, tipo DESC, id DESC LIMIT ? OFFSET ?""".formatted(BANDA_DE_VERDADE, filtro.sql),
                (r, i) -> new PaginaPublica(Publico.valueOf(r.getString("tipo")), r.getLong("id"), r.getString("nome"), r.getString("detalhe"), r.getString("caminho"), r.getBoolean("bloqueada")),
                AcessoService.hoje(), busca.trim(), POR_PAGINA + 1, inicio(pagina)));
    }

    public Uso uso() {
        Map<Tela, Integer> mudancas = new EnumMap<>(Tela.class);
        banco.query("SELECT h.tipo, count(*) AS total FROM historico h JOIN banda b ON b.id = h.banda_id WHERE h.criado_em > now() - interval '30 days' AND "
                        + BANDA_DE_VERDADE + " GROUP BY h.tipo",
                r -> {
                    mudancas.merge(Tipo.valueOf(r.getString("tipo")).getTela(), r.getInt("total"), Integer::sum);
                });
        return banco.queryForObject("""
                SELECT count(b.id) AS bandas, count(*) FILTER (WHERE EXISTS (SELECT 1 FROM evento WHERE banda_id = b.id)) AS agenda,
                       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM musica WHERE banda_id = b.id)) AS repertorio,
                       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM financeiro WHERE banda_id = b.id)) AS caixa,
                       count(*) FILTER (WHERE (SELECT count(*) FROM membro_banda WHERE banda_id = b.id) > 1) AS banda,
                       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM vaga WHERE banda_id = b.id)) AS vagas,
                       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM negociacao WHERE banda_id = b.id)) AS negociacoes, max(a.ativos) AS ativos,
                       max(a.celular) AS celular, max(a.computador) AS computador, max(a.instalado) AS instalado
                FROM (SELECT count(DISTINCT usuario_id) AS ativos, count(DISTINCT usuario_id) FILTER (WHERE celular) AS celular,
                             count(DISTINCT usuario_id) FILTER (WHERE NOT celular) AS computador, count(DISTINCT usuario_id) FILTER (WHERE instalado) AS instalado
                      FROM acesso WHERE dia > ?::date - 30) a LEFT JOIN banda b ON %s""".formatted(BANDA_DE_VERDADE),
                (r, i) -> {
                    var partes = new ArrayList<Parte>();
                    for (Tela tela : Tela.values()) partes.add(new Parte(tela, r.getInt(tela.name().toLowerCase()), mudancas.getOrDefault(tela, 0)));
                    return new Uso(r.getInt("bandas"), partes, r.getInt("ativos"), r.getInt("celular"), r.getInt("computador"), r.getInt("instalado"));
                }, AcessoService.hoje());
    }

    public Saude saude() {
        LocalDate hoje = AcessoService.hoje();
        return banco.queryForObject("""
                SELECT coalesce(sum(enviados) FILTER (WHERE dia = ?), 0) AS hoje, coalesce(sum(enviados), 0) AS mes, coalesce(sum(falhas), 0) AS falhas,
                       pg_database_size(current_database()) AS banco,
                       (SELECT coalesce(sum(tamanho), 0) FROM arquivo WHERE pronto) AS tamanho, (SELECT count(*) FROM arquivo WHERE pronto) AS arquivos
                FROM email_dia WHERE dia >= ?""",
                (r, i) -> new Saude(r.getInt("hoje"), r.getInt("mes"), r.getInt("falhas"), r.getLong("banco"), r.getLong("tamanho"), r.getInt("arquivos"),
                        Instant.ofEpochMilli(ManagementFactory.getRuntimeMXBean().getStartTime())), hoje, hoje.withDayOfMonth(1));
    }

    private static <T> Pagina<T> pagina(List<T> itens) {
        return new Pagina<>(itens.stream().limit(POR_PAGINA).toList(), itens.size() > POR_PAGINA);
    }

    private static long inicio(int pagina) {
        return Math.max(pagina, 0) * (long) POR_PAGINA;
    }

    private static List<String> textos(Array lista) throws SQLException {
        return List.of((String[]) lista.getArray());
    }

    private static Instant instante(ResultSet r, String coluna) throws SQLException {
        var valor = r.getTimestamp(coluna);
        return valor == null ? null : valor.toInstant();
    }
}
