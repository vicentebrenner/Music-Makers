package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Evento;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.Presenca;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.repository.EventoRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PresencaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.security.LimiteTentativas;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class AvisoAgenda {

    private static final Locale PT = Locale.of("pt", "BR");
    private static final int COMECA_AS = 9;
    private static final int DA_AGENDA_POR_DIA = 70;

    private final EventoRepository eventoRepository;
    private final MembroBandaRepository membroRepository;
    private final PresencaRepository presencaRepository;
    private final AutorizacaoService autorizacao;
    private final EmailService emailService;
    private final AvisoService avisos;
    private final LimiteTentativas limite;
    private final JdbcTemplate banco;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    void novo(Evento evento, int datas, LocalDate ultima) {
        paraOsOutros(evento, "EVENTO_NOVO", "NOVO", "/agenda/" + evento.getId(), ingles -> datas == 1 ? ""
                : ingles ? "It repeats: " + datas + " dates until " + dia(ultima, true) + "." : "Repete: são " + datas + " datas até " + dia(ultima, false) + ".");
    }

    // Mudou o dia ou a hora: as respostas zeraram, e o e-mail pede outra
    void mudou(Evento evento, boolean seguintes, LocalDateTime inicio, LocalDateTime fim, String local) {
        boolean remarcado = !inicio.equals(evento.getInicio()) || !fim.equals(evento.getFim());
        paraOsOutros(evento, remarcado ? "EVENTO_REMARCADO" : "EVENTO_MUDOU", "MUDOU", "/agenda/" + evento.getId(), ingles -> alcance(seguintes, ingles), ingles -> antes(evento, inicio, fim, local, ingles));
    }

    void cancelado(Evento evento, boolean seguintes) {
        paraOsOutros(evento, "EVENTO_CANCELADO", "MUDOU", "/agenda", ingles -> alcance(seguintes, ingles));
    }

    // Na véspera, a partir das 9h. Se o servidor estava dormindo, sai assim que ele acordar.
    @Scheduled(fixedDelayString = "PT15M", initialDelayString = "PT1M")
    @Transactional
    public void lembrar() {
        LocalDateTime agora = EventoService.agora();
        if (agora.getHour() < COMECA_AS) return;
        LocalDateTime fimDeAmanha = agora.toLocalDate().plusDays(2).atStartOfDay().minusNanos(1000);
        for (Evento evento : eventoRepository.findByLembreteEnviadoFalseAndInicioBetween(agora, fimDeAmanha)) {
            if (eventoRepository.marcarLembrete(evento.getId()) == 0) continue;
            var naoVao = presencaRepository.findByEventoIdIn(List.of(evento.getId())).stream()
                    .filter(p -> p.getResposta() == Presenca.Resposta.NAO_VOU).map(p -> p.getMembro().getId()).collect(Collectors.toSet());
            enviar(evento, "EVENTO_LEMBRETE", "LEMBRETE", "/agenda/" + evento.getId(), ingles -> "", ingles -> Map.of(), membro -> !naoVao.contains(membro.getId()));
            avisos.lembrete(evento, membroRepository.findByBandaIdOrderById(evento.getBanda().getId()).stream()
                    .filter(membro -> !naoVao.contains(membro.getId())).map(MembroBanda::getUsuario).toList());
        }
    }

    private void paraOsOutros(Evento evento, String modelo, String escolha, String pagina, Function<Boolean, String> extra) {
        paraOsOutros(evento, modelo, escolha, pagina, extra, ingles -> Map.of());
    }

    private void paraOsOutros(Evento evento, String modelo, String escolha, String pagina, Function<Boolean, String> extra, Function<Boolean, Map<String, String>> antes) {
        if (evento.getFim().isBefore(EventoService.agora())) return;
        Long autor = autorizacao.usuarioAtual().getId();
        enviar(evento, modelo, escolha, pagina, extra, antes, membro -> !membro.getUsuario().getId().equals(autor));
    }

    // escolha: o que a pessoa pode desligar nas Configurações
    private void enviar(Evento evento, String modelo, String escolha, String pagina, Function<Boolean, String> extra, Function<Boolean, Map<String, String>> antes, Predicate<MembroBanda> quem) {
        var mensagens = membroRepository.findByBandaIdOrderById(evento.getBanda().getId()).stream()
                .filter(quem)
                .map(MembroBanda::getUsuario)
                .filter(u -> u.isEmailVerificado() && !u.isSuspensa() && !u.getEmailsDesligados().contains(escolha))
                .map(usuario -> {
                    boolean ingles = "en".equals(usuario.getIdioma());
                    var dados = new HashMap<>(antes.apply(ingles));
                    dados.putAll(Map.of(
                            "banda", evento.getBanda().getNome(),
                            "evento", nome(evento, ingles),
                            "dia", daquiA(evento, ingles),
                            "data", comeco(dia(evento.getInicio().toLocalDate(), ingles)),
                            "horario", horario(evento.getInicio(), evento.getFim(), ingles) + entreParenteses(chegada(evento, ingles)),
                            "local", evento.getLocal() == null ? "" : evento.getLocal(),
                            "extra", extra.apply(ingles)));
                    return new EmailService.Mensagem(usuario, modelo, frontendUrl + pagina, dados);
                }).toList();
        // Passou da conta, o aviso segue no app e na notificação
        if (!mensagens.isEmpty() && sobraEmail(mensagens.size()) && limite.cabeEmailDaBanda(evento.getBanda().getId(), mensagens.size())) emailService.enviar(mensagens);
    }

    // O Resend grátis manda 100 por dia. O que sobra é de quem confirma a conta ou troca a senha
    private boolean sobraEmail(int quantos) {
        return banco.queryForObject("SELECT coalesce(sum(enviados), 0) FROM email_dia WHERE dia = ?", Integer.class, AcessoService.hoje()) + quantos <= DA_AGENDA_POR_DIA;
    }

    static String nome(Evento evento, boolean ingles) {
        if (evento.getTitulo() != null) return evento.getTitulo();
        return switch (evento.getTipo()) {
            case ENSAIO -> ingles ? "Rehearsal" : "Ensaio";
            case SHOW -> ingles ? "Gig" : "Show";
            case OUTRO -> ingles ? "Event" : "Compromisso";
        };
    }

    private static String alcance(boolean seguintes, boolean ingles) {
        if (!seguintes) return "";
        return ingles ? "This also applies to the following dates." : "Vale também para as datas seguintes.";
    }

    // Se o servidor passou a véspera dormindo, o lembrete sai no próprio dia
    private static String daquiA(Evento evento, boolean ingles) {
        boolean hoje = evento.getInicio().toLocalDate().equals(EventoService.agora().toLocalDate());
        return hoje ? (ingles ? "today" : "hoje") : ingles ? "tomorrow" : "amanhã";
    }

    // Só o que mudou, para sair riscado
    private static Map<String, String> antes(Evento evento, LocalDateTime inicio, LocalDateTime fim, String local, boolean ingles) {
        var antes = new HashMap<String, String>();
        if (!inicio.toLocalDate().equals(evento.getInicio().toLocalDate())) antes.put("dataAntes", comeco(dia(inicio.toLocalDate(), ingles)));
        String horario = horario(inicio, fim, ingles);
        if (!horario.equals(horario(evento.getInicio(), evento.getFim(), ingles))) antes.put("horarioAntes", horario);
        if (local != null && !local.equals(evento.getLocal())) antes.put("localAntes", local);
        return antes;
    }

    private static String horario(LocalDateTime inicio, LocalDateTime fim, boolean ingles) {
        var hora = hora(ingles);
        return hora.format(inicio) + (ingles ? " to " : " às ") + hora.format(fim);
    }

    // "Chegada às 18:00, passagem de som às 19:00", só com o que foi preenchido
    static String chegada(Evento evento, boolean ingles) {
        var partes = new ArrayList<String>();
        if (evento.getChegada() != null) partes.add((ingles ? "arrive at " : "chegada às ") + hora(ingles).format(evento.getChegada()));
        if (evento.getPassagem() != null) partes.add((ingles ? "soundcheck at " : "passagem de som às ") + hora(ingles).format(evento.getPassagem()));
        return partes.isEmpty() ? "" : comeco(String.join(", ", partes));
    }

    private static String entreParenteses(String texto) {
        return texto.isEmpty() ? "" : " (" + texto + ")";
    }

    private static DateTimeFormatter hora(boolean ingles) {
        return DateTimeFormatter.ofPattern(ingles ? "h:mm a" : "HH:mm", ingles ? Locale.ENGLISH : PT);
    }

    private static String comeco(String texto) {
        return Character.toUpperCase(texto.charAt(0)) + texto.substring(1);
    }

    private static String dia(LocalDate dia, boolean ingles) {
        return DateTimeFormatter.ofPattern(ingles ? "EEEE, MMMM d" : "EEEE, d 'de' MMMM", ingles ? Locale.ENGLISH : PT).format(dia);
    }
}
