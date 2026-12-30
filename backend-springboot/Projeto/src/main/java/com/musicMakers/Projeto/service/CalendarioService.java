package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.CalendarioResponse;
import com.musicMakers.Projeto.domain.entity.Evento;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.EventoRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.security.TokenAleatorio;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

// Agenda no formato iCalendar (RFC 5545), que Google, iPhone e Outlook sabem ler.
@Service
@RequiredArgsConstructor
public class CalendarioService {

    private static final DateTimeFormatter UTC = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);
    private static final int BYTES_POR_LINHA = 73;

    private final UsuarioRepository usuarioRepository;
    private final EventoRepository eventoRepository;
    private final AutorizacaoService autorizacao;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    public CalendarioResponse situacao() {
        return new CalendarioResponse(autorizacao.usuarioAtual().getCalendarioHash() != null, null);
    }

    // Criar de novo troca o endereço, e o antigo para de funcionar.
    @Transactional
    public CalendarioResponse criar() {
        String token = TokenAleatorio.novo();
        salvar(TokenAleatorio.hash(token));
        return new CalendarioResponse(true, frontendUrl + "/api/calendario/" + token + ".ics");
    }

    @Transactional
    public void desligar() {
        salvar(null);
    }

    @Transactional(readOnly = true)
    public String exportar(String token) {
        Usuario usuario = usuarioRepository.findByCalendarioHash(TokenAleatorio.hash(token)).filter(u -> !u.isSuspensa())
                .orElseThrow(() -> ApiException.naoEncontrado("Endereço não encontrado."));
        boolean ingles = "en".equals(usuario.getIdioma());
        String agora = UTC.format(Instant.now());
        StringBuilder ics = new StringBuilder();
        linha(ics, "BEGIN:VCALENDAR");
        linha(ics, "VERSION:2.0");
        linha(ics, "PRODID:-//Music Makers//Agenda//PT");
        linha(ics, "X-WR-CALNAME:Music Makers");
        for (Evento evento : eventoRepository.doUsuario(usuario.getId(), EventoService.agora().minusMonths(3))) {
            linha(ics, "BEGIN:VEVENT");
            linha(ics, "UID:evento-" + evento.getId() + "@musicmakers");
            linha(ics, "DTSTAMP:" + agora);
            linha(ics, "DTSTART:" + utc(evento.getInicio()));
            linha(ics, "DTEND:" + utc(evento.getFim()));
            linha(ics, "SUMMARY:" + texto(evento.getBanda().getNome() + ": " + AvisoAgenda.nome(evento, ingles)));
            if (evento.getLocal() != null) linha(ics, "LOCATION:" + texto(evento.getLocal()));
            String detalhes = Stream.of(AvisoAgenda.chegada(evento, ingles), Objects.requireNonNullElse(evento.getDescricao(), "")).filter(s -> !s.isEmpty()).collect(Collectors.joining("\n"));
            if (!detalhes.isEmpty()) linha(ics, "DESCRIPTION:" + texto(detalhes));
            linha(ics, "END:VEVENT");
        }
        linha(ics, "END:VCALENDAR");
        return ics.toString();
    }

    private void salvar(String hash) {
        usuarioRepository.findById(autorizacao.usuarioAtual().getId()).orElseThrow().setCalendarioHash(hash);
    }

    private static String utc(LocalDateTime hora) {
        return UTC.format(hora.atZone(EventoService.FUSO));
    }

    private static String texto(String valor) {
        return valor.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replaceAll("\\R", "\\\\n");
    }

    // O formato limita a linha a 75 bytes: o resto continua na próxima, depois de um espaço.
    private static void linha(StringBuilder ics, String conteudo) {
        int bytes = 0;
        for (int letra : conteudo.codePoints().toArray()) {
            String s = Character.toString(letra);
            int tamanho = s.getBytes(StandardCharsets.UTF_8).length;
            if (bytes + tamanho > BYTES_POR_LINHA) {
                ics.append("\r\n ");
                bytes = 1;
            }
            ics.append(s);
            bytes += tamanho;
        }
        ics.append("\r\n");
    }
}
