package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.HistoricoResponse;
import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.Evento;
import com.musicMakers.Projeto.domain.entity.Historico;
import com.musicMakers.Projeto.domain.entity.Historico.Mudanca;
import com.musicMakers.Projeto.domain.entity.Historico.Tela;
import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.repository.HistoricoRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class HistoricoService {

    private static final int POR_PAGINA = 30;
    private static final int TAMANHO = 2000;
    private static final Duration GUARDA = Duration.ofDays(180);
    // A tela do setlist salva a cada toque. Os toques seguidos viram uma linha só.
    private static final Duration JUNTA = Duration.ofMinutes(10);

    private final HistoricoRepository historicoRepository;
    private final AutorizacaoService autorizacao;

    @Transactional(readOnly = true)
    public HistoricoResponse listar(Long bandaId, Tela tela, Long pessoaId, LocalDate dia, Integer dias, Long antesDe) {
        autorizacao.exigirGestor(bandaId);
        Campos.data(dia);
        var tipos = Stream.of(Tipo.values()).filter(t -> tela == null || t.getTela() == tela).toList();
        // Um dia só ou os últimos tantos, contando hoje
        LocalDate comeco = dia != null || dias == null ? dia : LocalDate.now(EventoService.FUSO).minusDays(Math.clamp(dias, 1, 366) - 1);
        Instant de = comeco == null ? Instant.EPOCH : comeco.atStartOfDay(EventoService.FUSO).toInstant();
        Instant ate = dia == null ? Instant.now().plus(Duration.ofDays(1)) : dia.plusDays(1).atStartOfDay(EventoService.FUSO).toInstant();
        var achados = historicoRepository.listar(bandaId, tipos, pessoaId, de, ate, antesDe == null ? Long.MAX_VALUE : antesDe, Limit.of(POR_PAGINA + 1));
        return new HistoricoResponse(achados.stream().limit(POR_PAGINA).map(HistoricoResponse.Registro::de).toList(), achados.size() > POR_PAGINA,
                historicoRepository.pessoas(bandaId).stream().map(HistoricoResponse.Pessoa::de).toList());
    }

    void registrar(Tipo tipo, Banda banda, String item, Map<String, String> antes, Map<String, String> depois) {
        guardar(novo(tipo, banda, null, item), antes, depois);
    }

    void daPessoa(Tipo tipo, Banda banda, Usuario alvo, String item, Map<String, String> antes, Map<String, String> depois) {
        guardar(novo(tipo, banda, alvo, item), antes, depois);
    }

    // Sem ninguém mexendo: quem aparece é a própria pessoa
    void sozinho(Tipo tipo, Banda banda, Usuario pessoa) {
        guardar(novo(tipo, banda, null, null, pessoa), Map.of(), Map.of());
    }

    void doEvento(Tipo tipo, Evento evento, Usuario alvo, Map<String, String> antes, Map<String, String> depois) {
        Historico historico = novo(tipo, evento.getBanda(), alvo, nome(evento));
        historico.setQuando(evento.getInicio());
        guardar(historico, antes, depois);
    }

    void setlist(Evento evento, String antes, String depois) {
        Historico ultimo = historicoRepository.findFirstByBandaIdOrderByIdDesc(evento.getBanda().getId()).orElse(null);
        boolean seguido = ultimo != null && ultimo.getTipo() == Tipo.SETLIST_MUDADO && ultimo.getPessoa() != null
                && ultimo.getPessoa().getId().equals(autorizacao.usuarioAtual().getId())
                && nome(evento).equals(ultimo.getItem()) && evento.getInicio().equals(ultimo.getQuando())
                && ultimo.getCriadoEm().isAfter(Instant.now().minus(JUNTA));
        if (seguido) {
            antes = Objects.requireNonNullElse(ultimo.getMudancas().getFirst().de(), "");
            historicoRepository.delete(ultimo);
        }
        if (Objects.equals(antes, depois)) return;
        doEvento(Tipo.SETLIST_MUDADO, evento, null, campos("musicas", antes), campos("musicas", depois));
    }

    // Nome e valor em pares. Vazio e "não" não ocupam lugar.
    static Map<String, String> campos(Object... pares) {
        var campos = new LinkedHashMap<String, String>();
        for (int i = 0; i < pares.length; i += 2) {
            Object valor = pares[i + 1] instanceof BigDecimal numero ? numero.setScale(2, RoundingMode.HALF_UP).toPlainString() : pares[i + 1];
            if (valor != null && !Boolean.FALSE.equals(valor) && !valor.toString().isBlank()) campos.put((String) pares[i], valor.toString());
        }
        return campos;
    }

    // Evento sem nome guarda o tipo no lugar, e o site traduz.
    static String nome(Evento evento) {
        return evento.getTitulo() == null ? evento.getTipo().name() : evento.getTitulo();
    }

    @Scheduled(fixedDelayString = "P1D", initialDelayString = "PT5M")
    @Transactional
    public void limpar() {
        historicoRepository.apagarAnterioresA(Instant.now().minus(GUARDA));
    }

    private Historico novo(Tipo tipo, Banda banda, Usuario alvo, String item) {
        return novo(tipo, banda, alvo, item, autorizacao.usuarioAtual());
    }

    private static Historico novo(Tipo tipo, Banda banda, Usuario alvo, String item, Usuario pessoa) {
        Historico historico = new Historico();
        historico.setTipo(tipo);
        historico.setBanda(banda);
        historico.setPessoa(pessoa);
        historico.setAlvo(alvo);
        historico.setItem(item);
        return historico;
    }

    private void guardar(Historico historico, Map<String, String> antes, Map<String, String> depois) {
        // Salvar sem mudar nada não vira histórico
        if (antes.equals(depois) && !antes.isEmpty()) return;
        historico.setMudancas(Stream.concat(antes.keySet().stream(), depois.keySet().stream()).distinct()
                .filter(campo -> !Objects.equals(antes.get(campo), depois.get(campo)))
                .map(campo -> new Mudanca(campo, cortar(antes.get(campo)), cortar(depois.get(campo)))).toList());
        historicoRepository.save(historico);
    }

    private static String cortar(String texto) {
        return texto == null || texto.length() <= TAMANHO ? texto : texto.substring(0, TAMANHO) + "…";
    }
}
