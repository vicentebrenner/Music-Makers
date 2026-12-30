package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.UUID;

// Banda cover fictícia para quem quer ver o app sem criar conta. As pessoas daqui não aparecem em busca nem em página pública.
@Service
@RequiredArgsConstructor
public class Demonstracao {

    static final String EMAIL = "demo@musicmakers.invalid";
    private static final String GUNS = "Guns N' Roses";
    private static final String LETRA = """
            [Intro] G  D  Em  C

            [Verso]
            G                D
            A noite desce no cais
            Em               C
            E o som começa a chamar
            G                 D
            Quem vem de longe demais
            Em              C
            Tem uma luz pra voltar

            [Refrão]
            C             G
            Luz do porto, acende
            D               Em
            Que a banda vai tocar
            C         G
            Quem ouve entende
            D             G
            Que é hora de cantar

            [Verso]
            G                  D
            Um amplificador no chão
            Em                C
            Quatro amigos e o mar
            G               D
            Bate na caixa o trovão
            Em              C
            Que ninguém vai calar

            [Refrão]
            C             G
            Luz do porto, acende
            D               Em
            Que a banda vai tocar
            C         G
            Quem ouve entende
            D             G
            Que é hora de cantar

            [Final] C  G  D  G
            """;
    private static final String BALADA = """
            [Intro] Am  F  C  G

            [Verso]
            Am               F
            Deixei a chave na porta
            C                G
            E o rádio ligado no chão
            Am                  F
            A estrada é longa e torta
            C              G
            Mas cabe no violão

            [Refrão]
            F            C
            Estrada de sal
            G             Am
            Me leva outra vez
            F             C
            O fim do quintal
            G            Am
            É onde o mar se fez

            [Final] F  G  Am
            """;

    private final JdbcTemplate banco;
    private final UsuarioRepository usuarioRepository;
    private final FotoService fotos;

    @Value("${app.demonstracao}")
    private boolean ligada;

    public Usuario conta() {
        return usuarioRepository.findFirstByEmailIgnoreCase(EMAIL).filter(u -> ligada && u.isDemonstracao())
                .orElseThrow(() -> ApiException.naoEncontrado("Demonstração indisponível."));
    }

    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(cron = "0 0 4 * * *", zone = "America/Sao_Paulo")
    @Transactional
    public void montar() {
        // Os arquivos ficam sem banda quando ela sai: vão antes. A Banda de Teste de cada admin não é daqui
        banco.update("DELETE FROM arquivo WHERE chave LIKE ? AND (banda_id IS NULL OR banda_id IN (SELECT id FROM banda WHERE teste_de IS NULL))", ArquivoService.DEMONSTRACAO + "%");
        banco.update("DELETE FROM banda b WHERE teste_de IS NULL AND EXISTS (SELECT 1 FROM membro_banda m JOIN usuario u ON u.id = m.usuario_id WHERE m.banda_id = b.id AND u.demonstracao)");
        banco.update("DELETE FROM usuario u WHERE demonstracao AND NOT EXISTS (SELECT 1 FROM membro_banda m WHERE m.usuario_id = u.id)"
                + " AND NOT EXISTS (SELECT 1 FROM candidatura c JOIN perfil_musico p ON p.id = c.perfil_musico_id WHERE p.usuario_id = u.id)");
        if (ligada) criar("Paradise Cover", EMAIL, "");
    }

    // A mesma banda fictícia, só que de um admin, onde ele mexe de verdade
    long criarTeste(long admin) {
        String fim = "-teste" + admin;
        long banda = criar("Banda de Teste", "marina" + fim + "@musicmakers.invalid", fim);
        banco.update("UPDATE banda SET teste_de = ?, teste_tipo = (SELECT tipo_usuario FROM usuario WHERE id = ?) WHERE id = ?", admin, admin, banda);
        encher(admin, banda, fim);
        return banda;
    }

    // O que a demonstração não tem: mais músicas, agenda cheia, vagas com candidatos e avisos
    private void encher(long admin, long banda, String fim) {
        long marina = banco.queryForObject("SELECT usuario_id FROM membro_banda WHERE banda_id = ? AND dono", Long.class, banda);
        var membros = banco.queryForList("SELECT id FROM membro_banda WHERE banda_id = ? ORDER BY id", Long.class, banda);
        Object[][] musicas = {{"Mr. Brownstone", GUNS, "PRONTA", "A", 106, 226, null}, {"Knockin' on Heaven's Door", GUNS, "PRONTA", "G", 66, 336, null},
                {"You Could Be Mine", GUNS, "PRONTA", "F#m", 150, 343, null}, {"It's So Easy", GUNS, "EM_ESTUDO", "A", 150, 201, null},
                {"Used to Love Her", GUNS, "EM_ESTUDO", "D", 134, 190, null}, {"Rocket Queen", GUNS, "NOVA", "E", 113, 373, null},
                {"Estrada de Sal", "Autoral", "PRONTA", "Am", 76, 214, BALADA}, {"Última Sessão", "Autoral", "EM_ESTUDO", "Em", 128, 198, null},
                {"Garagem 27", "Autoral", "EM_ESTUDO", "A", 140, 175, null}, {"Domingo Elétrico", "Autoral", "NOVA", "D", 118, 222, null}};
        long[] ids = new long[musicas.length];
        for (int i = 0; i < musicas.length; i++) {
            Object[] m = musicas[i];
            ids[i] = id("INSERT INTO musica (banda_id, nome, origem, status, tom, bpm, duracao, letra) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id", banda, m[0], m[1], m[2], m[3], m[4], m[5], m[6]);
            arquivo(banda, ids[i], "TABLATURA", "Guitarra", "guitarra");
            arquivo(banda, ids[i], "TABLATURA", "Baixo", "baixo");
        }

        LocalDateTime hoje = EventoService.agora().toLocalDate().atStartOfDay();
        evento(banda, marina, "ENSAIO", null, hoje.minusDays(9).withHour(19), 3, "Estúdio Garagem", false);
        long ensaio = evento(banda, marina, "ENSAIO", "Ensaio geral", hoje.plusDays(5).withHour(19), 2, "Estúdio Garagem", false);
        evento(banda, marina, "SHOW", "Noite do Rock", hoje.plusDays(20).withHour(22), 3, "Pub da Esquina", false);
        evento(banda, marina, "ENSAIO", null, hoje.plusDays(23).withHour(19), 3, "Estúdio Garagem", false);
        long casamento = evento(banda, marina, "SHOW", "Casamento na Serra", hoje.plusDays(34).withHour(18), 4, "Sítio das Araucárias", false);
        for (int i = 0; i < 7; i++) banco.update("INSERT INTO agenda_musica (evento_id, musica_id, ordem_execucao) VALUES (?, ?, ?)", casamento, ids[i], i);
        long proximo = banco.queryForObject("SELECT id FROM evento WHERE banda_id = ? AND inicio > ? ORDER BY inicio LIMIT 1", Long.class, banda, Timestamp.valueOf(hoje));
        for (int i = 1; i < membros.size(); i++) {
            presenca(proximo, membros.get(i), i == 3 ? "TALVEZ" : "VOU");
            presenca(ensaio, membros.get(i), i == 2 ? "NAO_VOU" : "VOU");
        }

        lancamento(banda, casamento, null, "RECEITA", "Sinal do Casamento na Serra", "1200.00", hoje, "Show", "PAGO");
        lancamento(banda, null, null, "RECEITA", "Venda de camisetas", "340.00", hoje.minusDays(2), "Divulgação", "PAGO");
        lancamento(banda, null, null, "DESPESA", "Cartazes e adesivos", "120.00", hoje.minusDays(3), "Divulgação", "PAGO");
        lancamento(banda, null, null, "DESPESA", "Lanche do ensaio", "86.50", hoje.minusDays(9), "Alimentação", "PAGO");
        lancamento(banda, null, null, "DESPESA", "Revisão do amplificador", "280.00", hoje, "Equipamento", "PENDENTE");

        negociacao(banda, marina, "Casamento na Serra", "Família Duarte", hoje.plusDays(34), "4000.00", null, null, "FECHADO", 6, casamento);

        long teclado = vaga(banda, "Tecladista para shows de verão", "Teclado", "Ensaios às terças e shows nos fins de semana. Precisa ter teclado próprio", "Intermediário", "ABERTA");
        long apoio = vaga(banda, "Segunda voz", "Vocal", "Para as harmonias dos refrões e as músicas acústicas", "Iniciante", "ABERTA");
        vaga(banda, "Baterista substituto", "Bateria", "Só para datas em que o Caio não pode", "Avançado", "PAUSADA");
        long lia = candidato("Lia Ferraz", "lia" + fim, "Teclado, Piano", "Avançado", teclado, "Toco teclado há oito anos e já fiz cover de hard rock. Posso ensaiar às terças", "PENDENTE");
        candidato("Davi Rocha", "davi" + fim, "Teclado", "Intermediário", teclado, "Tenho teclado e carro. Conheço metade do repertório", "PENDENTE");
        candidato("Nina Prado", "nina" + fim, "Vocal, Violão", "Intermediário", apoio, "Canto em coral e adoro fazer a segunda voz", "APROVADO");

        aviso(admin, banda, marina, "EVENTO_NOVO", casamento, "Casamento na Serra", hoje.plusDays(34).withHour(18), true, 50);
        aviso(admin, banda, marina, "EVENTO_MUDOU", ensaio, "Ensaio geral", hoje.plusDays(5).withHour(19), false, 20);
        aviso(admin, banda, lia, "CANDIDATURA", teclado, "Tecladista para shows de verão", null, false, 3);
    }

    private long vaga(long banda, String titulo, String instrumento, String descricao, String nivel, String status) {
        return id("INSERT INTO vaga (banda_id, titulo, instrumento_necessario, descricao, nivel_experiencia, status, cidade, estado, pagamento, ensaios) VALUES (?, ?, ?, ?, ?, ?, 'Porto Alegre', 'RS', 'CACHE', 'Terças à noite') RETURNING id",
                banda, titulo, instrumento, descricao, nivel, status);
    }

    private void negociacao(long banda, long quem, String titulo, String contratante, LocalDateTime dia, String valor, String passo, LocalDateTime em, String etapa, int parado, Long evento) {
        Timestamp mudou = Timestamp.valueOf(LocalDateTime.now().minusDays(parado));
        long id = id("INSERT INTO negociacao (banda_id, evento_id, titulo, contratante, telefone, dia, valor, proximo_passo, proximo_em, etapa, mudou_em, fechou_em, avisado_em) VALUES (?, ?, ?, ?, '(00) 00000-0000', ?::date, ?::numeric, ?, ?::date, ?, ?, CASE WHEN ? = 'FECHADO' THEN current_date END, current_date) RETURNING id",
                banda, evento, titulo, contratante, dia == null ? null : dia.toLocalDate().toString(), valor, passo, em == null ? null : em.toLocalDate().toString(), etapa, mudou, etapa);
        banco.update("INSERT INTO negociacao_etapa (negociacao_id, pessoa_id, etapa, criado_em) VALUES (?, ?, ?, ?)", id, quem, etapa, mudou);
    }

    private long candidato(String nome, String email, String instrumentos, String nivel, long vaga, String mensagem, String status) {
        long pessoa = pessoa(nome, email + "@musicmakers.invalid", "MUSICO");
        perfil(pessoa, instrumentos, nivel);
        banco.update("INSERT INTO candidatura (perfil_musico_id, vaga_id, mensagem, status) SELECT id, ?, ?, ? FROM perfil_musico WHERE usuario_id = ?", vaga, mensagem, status, pessoa);
        return pessoa;
    }

    private void aviso(long usuario, long banda, long pessoa, String tipo, long alvo, String assunto, LocalDateTime quando, boolean lido, int horasAtras) {
        banco.update("INSERT INTO aviso (usuario_id, banda_id, pessoa_id, tipo, alvo_id, assunto, quando, lido, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, now() - make_interval(hours => ?))",
                usuario, banda, pessoa, tipo, alvo, assunto, quando == null ? null : Timestamp.valueOf(quando), lido, horasAtras);
    }

    void apagarTeste(long banda) {
        banco.update("DELETE FROM arquivo WHERE chave LIKE ? AND banda_id = ?", ArquivoService.DEMONSTRACAO + "%", banda);
        var pessoas = banco.queryForList("""
                SELECT u.id FROM usuario u WHERE u.demonstracao AND (EXISTS (SELECT 1 FROM membro_banda m WHERE m.usuario_id = u.id AND m.banda_id = ?)
                OR EXISTS (SELECT 1 FROM candidatura c JOIN perfil_musico p ON p.id = c.perfil_musico_id JOIN vaga v ON v.id = c.vaga_id WHERE p.usuario_id = u.id AND v.banda_id = ?))""", Long.class, banda, banda);
        banco.update("DELETE FROM banda WHERE id = ?", banda);
        for (Long pessoa : pessoas) banco.update("DELETE FROM usuario WHERE id = ?", pessoa);
    }

    private long criar(String nome, String email, String fim) {
        long marina = pessoa("Marina Costa", email, "GESTOR");
        long rafael = pessoa("Rafael Lima", "rafael" + fim + "@musicmakers.invalid", "MUSICO");
        long teo = pessoa("Téo Martins", "teo" + fim + "@musicmakers.invalid", "MUSICO");
        long bia = pessoa("Bia Souza", "bia" + fim + "@musicmakers.invalid", "MUSICO");
        long caio = pessoa("Caio Nunes", "caio" + fim + "@musicmakers.invalid", "MUSICO");
        long banda = id("""
                INSERT INTO banda (nome, genero_musical, descricao, cidade, estado) VALUES
                (?, 'Hard rock', 'Cover de Guns N'' Roses para bares, festas e encontros de motos.', 'Porto Alegre', 'RS') RETURNING id""", nome);
        long[] membros = {membro(marina, banda, "Vocal", true), membro(rafael, banda, "Guitarra", false), membro(teo, banda, "Guitarra", false),
                membro(bia, banda, "Baixo", false), membro(caio, banda, "Bateria", false)};
        for (int i = 1; i < membros.length; i++) {
            banco.update("INSERT INTO permissao_membro (membro_banda_id, modulo, permitido) VALUES (?, 'agenda', true), (?, 'repertorio', true)", membros[i], membros[i]);
        }
        perfil(marina, "Vocal, Violão", "Avançado");
        perfil(rafael, "Guitarra", "Avançado");
        perfil(teo, "Guitarra, Violão", "Intermediário");
        perfil(bia, "Baixo", "Intermediário");
        perfil(caio, "Bateria", "Avançado");
        foto("usuario", marina, "marina");
        foto("usuario", rafael, "rafael");
        foto("usuario", teo, "teo");
        foto("usuario", bia, "bia");
        foto("usuario", caio, "caio");
        foto("banda", banda, "banda");

        String[][] musicas = {{"Welcome to the Jungle", GUNS, "PRONTA", "E", "123", "274"}, {"Sweet Child O' Mine", GUNS, "PRONTA", "D", "125", "356"},
                {"Patience", GUNS, "PRONTA", "G", "120", "356"}, {"Luz do Porto", "Autoral", "PRONTA", "G", "92", "186"},
                {"Paradise City", GUNS, "PRONTA", "G", "100", "406"}, {"November Rain", GUNS, "EM_ESTUDO", "C", "79", "537"},
                {"Don't Cry", GUNS, "EM_ESTUDO", "Am", "62", "284"}, {"Civil War", GUNS, "NOVA", "Em", "80", "462"}};
        long[] ids = new long[musicas.length];
        for (int i = 0; i < musicas.length; i++) {
            String[] m = musicas[i];
            ids[i] = id("INSERT INTO musica (banda_id, nome, origem, status, tom, bpm, duracao) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id",
                    banda, m[0], m[1], m[2], m[3], Integer.parseInt(m[4]), Integer.parseInt(m[5]));
            arquivo(banda, ids[i], "LETRA", "Vocal", "letra");
            arquivo(banda, ids[i], "TABLATURA", "Guitarra", "guitarra");
            arquivo(banda, ids[i], "TABLATURA", "Baixo", "baixo");
            arquivo(banda, ids[i], "PARTITURA", "Bateria", "bateria");
            arquivo(banda, ids[i], "PARTITURA", null, "mapa");
            if (m[0].equals("Patience")) arquivo(banda, ids[i], "CIFRA", "Violão", "violao");
        }

        banco.update("UPDATE musica SET letra = ? WHERE id = ?", LETRA, ids[3]);

        LocalDateTime hoje = EventoService.agora().toLocalDate().atStartOfDay();
        long showPassado = evento(banda, marina, "SHOW", "Aniversário do Clube", hoje.minusDays(5).withHour(21), 3, "Clube Náutico", false);
        evento(banda, marina, "ENSAIO", null, hoje.plusDays(2).withHour(19), 3, "Estúdio Garagem", false);
        long show = evento(banda, marina, "SHOW", "Festival de Verão", hoje.plusDays(6).withHour(21), 2, "Bar do Porto", true);
        banco.update("UPDATE evento SET chegada = '18:30', passagem = '19:30' WHERE id = ?", show);
        evento(banda, marina, "ENSAIO", null, hoje.plusDays(9).withHour(19), 3, "Estúdio Garagem", false);
        evento(banda, marina, "SHOW", "Encontro de Motos", hoje.plusDays(13).withHour(20), 4, "Parque da Harmonia", false);
        for (int i = 0; i < 5; i++) banco.update("INSERT INTO agenda_musica (evento_id, musica_id, ordem_execucao) VALUES (?, ?, ?)", show, ids[i], i);
        presenca(show, membros[1], "VOU");
        presenca(show, membros[2], "VOU");
        presenca(show, membros[3], "TALVEZ");
        presenca(show, membros[4], "VOU");

        lancamento(banda, showPassado, null, "RECEITA", "Cachê do show", "1800.00", hoje.minusDays(5), "Show", "PAGO");
        lancamento(banda, showPassado, null, "DESPESA", "Transporte do equipamento", "150.00", hoje.minusDays(5), "Transporte", "PAGO");
        lancamento(banda, showPassado, rafael, "DESPESA", "Rafael Lima", "400.00", hoje.minusDays(5), "Cachê", "PAGO");
        lancamento(banda, showPassado, bia, "DESPESA", "Bia Souza", "400.00", hoje.minusDays(5), "Cachê", "PENDENTE");
        lancamento(banda, null, null, "DESPESA", "Cordas e baquetas", "95.90", hoje.minusDays(12), "Equipamento", "PAGO");
        lancamento(banda, show, null, "RECEITA", "Sinal do Festival de Verão", "600.00", hoje.minusDays(1), "Show", "PENDENTE");
        String[][] antes = {{"900.00", "310.00"}, {"0.00", "240.00"}, {"1500.00", "420.00"}, {"700.00", "180.00"}, {"1200.00", "650.00"}};
        for (int i = 0; i < antes.length; i++) {
            LocalDateTime dia = hoje.withDayOfMonth(10).minusMonths(antes.length - i);
            if (i != 1) lancamento(banda, null, null, "RECEITA", "Cachê", antes[i][0], dia, "Show", "PAGO");
            lancamento(banda, null, null, "DESPESA", "Aluguel do estúdio", antes[i][1], dia.plusDays(3), "Estúdio", "PAGO");
        }

        negociacao(banda, marina, "Festa de fim de ano da empresa", "Carla Nunes", hoje.plusDays(48), "2800.00", "Perguntar o tamanho do palco", hoje.plusDays(1), "CONTATO", 1, null);
        negociacao(banda, marina, "Bar do Farol", "Jonas Reis", null, null, null, null, "CONTATO", 9, null);
        negociacao(banda, marina, "Formatura no Clube União", "Comissão da turma", hoje.plusDays(55), "3500.00", "Ligar para saber da proposta", hoje, "PROPOSTA", 3, null);
        negociacao(banda, marina, "Festa do motoclube", "Paulo Vidal", hoje.plusDays(27), "2200.00", "Combinar o som", hoje.plusDays(2), "NEGOCIANDO", 2, null);
        negociacao(banda, marina, "Aniversário de 50 anos", "Helena Prates", hoje.plusDays(41), "1900.00", "Cobrar o sinal", hoje.plusDays(3), "RESERVADA", 4, null);
        negociacao(banda, marina, "Festival de Verão", "Prefeitura", hoje.plusDays(6), "2000.00", null, null, "FECHADO", 6, show);

        historico(banda, marina, null, "EVENTO_CRIADO", "Encontro de Motos", hoje.plusDays(13).withHour(20), 74, "local", null, "Parque da Harmonia");
        historico(banda, marina, caio, "INTEGRANTE_MUDADO", null, null, 52, "acessoRepertorio", null, "true");
        historico(banda, teo, null, "MUSICA_MUDADA", "November Rain", null, 49, "situacaoMusica", "NOVA", "EM_ESTUDO");
        historico(banda, marina, null, "LANCAMENTO_MUDADO", "Cordas e baquetas", null, 27, "valor", "85.90", "95.90");
        historico(banda, bia, null, "SETLIST_MUDADO", "Festival de Verão", hoje.plusDays(6).withHour(21), 5, "musicas",
                "Welcome to the Jungle\nSweet Child O' Mine\nPatience\nLuz do Porto",
                "Welcome to the Jungle\nSweet Child O' Mine\nPatience\nLuz do Porto\nParadise City");
        historico(banda, rafael, null, "MUSICA_EXCLUIDA", "Live and Let Die", null, 2, "artista", "Paul McCartney", null);
        return banda;
    }

    private long pessoa(String nome, String email, String tipo) {
        return id("""
                INSERT INTO usuario (nome, email, senha, tipo_usuario, email_verificado, demonstracao, data_cadastro)
                VALUES (?, ?, ?, ?, false, true, now()) RETURNING id""", nome, email, "!" + UUID.randomUUID(), tipo);
    }

    private long membro(long usuario, long banda, String funcao, boolean gestor) {
        return id("INSERT INTO membro_banda (usuario_id, banda_id, funcao, gestor, dono) VALUES (?, ?, ?, ?, ?) RETURNING id", usuario, banda, funcao, gestor, gestor);
    }

    // Desenhos feitos para a demonstração, sem gente de verdade.
    private void foto(String dono, long id, String nome) {
        try {
            fotos.trocar(dono, id, new ClassPathResource("demo/" + nome + ".jpg").getContentAsByteArray());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private void arquivo(long banda, long musica, String tipo, String instrumento, String nome) {
        banco.update("""
                INSERT INTO arquivo (banda_id, musica_id, tipo, instrumento, nome, chave, formato, tamanho, pronto, criado_em)
                VALUES (?, ?, ?, ?, ?, ?, 'application/pdf', 30000, true, now())""",
                banda, musica, tipo, instrumento, nome + ".pdf", ArquivoService.DEMONSTRACAO + nome + ".pdf?musica=" + musica);
    }

    private void perfil(long usuario, String instrumentos, String nivel) {
        banco.update("INSERT INTO perfil_musico (usuario_id, instrumentos_principais, nivel_habilidade, cidade, estado) VALUES (?, ?, ?, 'Porto Alegre', 'RS')",
                usuario, instrumentos, nivel);
    }

    private long evento(long banda, long autor, String tipo, String titulo, LocalDateTime inicio, int horas, String local, boolean publico) {
        return id("""
                INSERT INTO evento (banda_id, criado_por, tipo, titulo, inicio, fim, local, publico, lembrete_enviado)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, true) RETURNING id""",
                banda, autor, tipo, titulo, Timestamp.valueOf(inicio), Timestamp.valueOf(inicio.plusHours(horas)), local, publico);
    }

    private void presenca(long evento, long membro, String resposta) {
        banco.update("INSERT INTO presenca (evento_id, membro_banda_id, resposta) VALUES (?, ?, ?)", evento, membro, resposta);
    }

    private void lancamento(long banda, Long evento, Long pessoa, String tipo, String descricao, String valor, LocalDateTime dia, String categoria, String status) {
        banco.update("""
                INSERT INTO financeiro (banda_id, evento_id, pessoa_id, tipo, descricao, valor, data_transacao, categoria, status)
                VALUES (?, ?, ?, ?, ?, ?::numeric, ?, ?, ?)""", banda, evento, pessoa, tipo, descricao, valor, dia.toLocalDate(), categoria, status);
    }

    private void historico(long banda, long pessoa, Long alvo, String tipo, String item, LocalDateTime quando, int horasAtras, String campo, String de, String para) {
        banco.update("""
                INSERT INTO historico (banda_id, pessoa_id, alvo_id, tipo, item, quando, mudancas, criado_em)
                VALUES (?, ?, ?, ?, ?, ?, jsonb_build_array(jsonb_build_object('campo', ?::text, 'de', ?::text, 'para', ?::text)), now() - make_interval(hours => ?))""",
                banda, pessoa, alvo, tipo, item, quando == null ? null : Timestamp.valueOf(quando), campo, de, para, horasAtras);
    }

    private long id(String sql, Object... valores) {
        return banco.queryForObject(sql, Long.class, valores);
    }
}
