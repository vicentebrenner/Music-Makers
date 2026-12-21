package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.UUID;

// Banda fictícia para quem quer ver o app sem criar conta. As pessoas daqui não aparecem em busca nem em página pública.
@Service
@RequiredArgsConstructor
public class Demonstracao {

    static final String EMAIL = "demo@musicmakers.invalid";

    private final JdbcTemplate banco;
    private final UsuarioRepository usuarioRepository;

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
        banco.update("DELETE FROM banda b WHERE EXISTS (SELECT 1 FROM membro_banda m JOIN usuario u ON u.id = m.usuario_id WHERE m.banda_id = b.id AND u.demonstracao)");
        banco.update("DELETE FROM usuario WHERE demonstracao");
        if (!ligada) return;

        long marina = pessoa("Marina Costa", EMAIL, "GESTOR");
        long rafael = pessoa("Rafael Lima", "rafael@musicmakers.invalid", "MUSICO");
        long bia = pessoa("Bia Souza", "bia@musicmakers.invalid", "MUSICO");
        long caio = pessoa("Caio Nunes", "caio@musicmakers.invalid", "MUSICO");
        long banda = id("""
                INSERT INTO banda (nome, genero_musical, descricao, cidade, estado) VALUES
                ('Banda Aurora', 'Pop rock', 'Pop rock nacional para festas e bares.', 'Porto Alegre', 'RS') RETURNING id""");
        long[] membros = {membro(marina, banda, "Voz", true), membro(rafael, banda, "Guitarra", false), membro(bia, banda, "Baixo", false), membro(caio, banda, "Bateria", false)};
        for (long m : new long[]{membros[1], membros[2], membros[3]}) {
            banco.update("INSERT INTO permissao_membro (membro_banda_id, modulo, permitido) VALUES (?, 'agenda', true), (?, 'repertorio', true)", m, m);
        }
        perfil(rafael, "Guitarra, Violão", "Avançado");
        perfil(bia, "Baixo", "Intermediário");
        perfil(caio, "Bateria", "Avançado");

        String[][] musicas = {{"Aurora", "Autoral", "PRONTA", "E", "120", "215"}, {"Meu Erro", "Cover", "PRONTA", "A", "132", "210"},
                {"Sutilmente", "Cover", "PRONTA", "D", "88", "248"}, {"Tempo Perdido", "Cover", "PRONTA", "C", "108", "300"},
                {"Pais e Filhos", "Cover", "EM_ESTUDO", "G", "76", "318"}, {"Vento Sul", "Autoral", "EM_ESTUDO", "B", "140", "198"},
                {"Ainda é Cedo", "Cover", "NOVA", "E", "118", "236"}, {"Casa no Litoral", "Autoral", "NOVA", "F", "96", "222"}};
        long[] ids = new long[musicas.length];
        for (int i = 0; i < musicas.length; i++) {
            String[] m = musicas[i];
            ids[i] = id("INSERT INTO musica (banda_id, nome, origem, status, tom, bpm, duracao) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id",
                    banda, m[0], m[1], m[2], m[3], Integer.parseInt(m[4]), Integer.parseInt(m[5]));
        }

        LocalDateTime hoje = EventoService.agora().toLocalDate().atStartOfDay();
        long showPassado = evento(banda, marina, "SHOW", "Aniversário do Clube", hoje.minusDays(5).withHour(21), 3, "Clube Náutico", false);
        evento(banda, marina, "ENSAIO", null, hoje.plusDays(2).withHour(19), 3, "Estúdio Garagem", false);
        long show = evento(banda, marina, "SHOW", "Festival de Verão", hoje.plusDays(6).withHour(21), 2, "Bar do Porto", true);
        evento(banda, marina, "ENSAIO", null, hoje.plusDays(9).withHour(19), 3, "Estúdio Garagem", false);
        evento(banda, marina, "SHOW", "Casamento Ana e Leo", hoje.plusDays(13).withHour(20), 4, "Espaço Jardim", false);
        for (int i = 0; i < 5; i++) banco.update("INSERT INTO agenda_musica (evento_id, musica_id, ordem_execucao) VALUES (?, ?, ?)", show, ids[i], i);
        presenca(show, membros[1], "VOU");
        presenca(show, membros[2], "VOU");
        presenca(show, membros[3], "TALVEZ");

        lancamento(banda, showPassado, null, "RECEITA", "Cachê do show", "1800.00", hoje.minusDays(5), "Show", "PAGO");
        lancamento(banda, showPassado, null, "DESPESA", "Transporte do equipamento", "150.00", hoje.minusDays(5), "Transporte", "PAGO");
        lancamento(banda, showPassado, rafael, "DESPESA", "Rafael Lima", "400.00", hoje.minusDays(5), "Cachê", "PAGO");
        lancamento(banda, showPassado, bia, "DESPESA", "Bia Souza", "400.00", hoje.minusDays(5), "Cachê", "PENDENTE");
        lancamento(banda, null, null, "DESPESA", "Cordas e baquetas", "95.90", hoje.minusDays(12), "Equipamento", "PAGO");
        lancamento(banda, show, null, "RECEITA", "Sinal do Festival de Verão", "600.00", hoje.minusDays(1), "Show", "PENDENTE");
    }

    private long pessoa(String nome, String email, String tipo) {
        return id("""
                INSERT INTO usuario (nome, email, senha, tipo_usuario, email_verificado, demonstracao, data_cadastro)
                VALUES (?, ?, ?, ?, false, true, now()) RETURNING id""", nome, email, "!" + UUID.randomUUID(), tipo);
    }

    private long membro(long usuario, long banda, String funcao, boolean gestor) {
        return id("INSERT INTO membro_banda (usuario_id, banda_id, funcao, gestor) VALUES (?, ?, ?, ?) RETURNING id", usuario, banda, funcao, gestor);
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

    private long id(String sql, Object... valores) {
        return banco.queryForObject(sql, Long.class, valores);
    }
}
