package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.domain.dto.AgendaResponse;
import com.musicMakers.Projeto.domain.dto.ConflitoResponse;
import com.musicMakers.Projeto.domain.dto.EventoRequest;
import com.musicMakers.Projeto.domain.dto.EventoResponse;
import com.musicMakers.Projeto.domain.entity.Aviso;
import com.musicMakers.Projeto.domain.entity.Evento;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.Negociacao;
import com.musicMakers.Projeto.domain.entity.Presenca;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.EventoRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.NegociacaoRepository;
import com.musicMakers.Projeto.repository.PresencaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;

// Todo membro vê e responde. Criar e mudar é do gestor e de quem recebeu o módulo agenda.
@Service
@RequiredArgsConstructor
public class EventoService {

    public static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final String MODULO = "agenda";
    // Longe do uso de qualquer banda: só impede uma conta de encher o banco sozinha
    private static final int POR_BANDA = 5_000;

    public enum Alcance {UM, SEGUINTES}

    private final EventoRepository eventoRepository;
    private final PresencaRepository presencaRepository;
    private final MembroBandaRepository membroRepository;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;
    private final AvisoAgenda aviso;
    private final AvisoService avisos;
    private final FinanceiroService financeiro;
    private final NegociacaoRepository negociacaoRepository;

    @Transactional(readOnly = true)
    public AgendaResponse listar(Long bandaId, LocalDate de, LocalDate ate) {
        MembroBanda membro = autorizacao.exigirMembro(bandaId);
        if (ate.isBefore(de) || de.plusYears(2).isBefore(ate)) throw ApiException.invalido("Período inválido.");
        return new AgendaResponse(autorizacao.podeVer(membro, MODULO),
                montar(membro, eventoRepository.listar(bandaId, de.atStartOfDay(), ate.plusDays(1).atStartOfDay())));
    }

    @Transactional(readOnly = true)
    public AgendaResponse buscar(Long id) {
        Evento evento = carregarDaMinhaBanda(id);
        MembroBanda membro = autorizacao.exigirMembro(evento.getBanda().getId());
        return new AgendaResponse(autorizacao.podeVer(membro, MODULO), montar(membro, List.of(evento)));
    }

    @Transactional(readOnly = true)
    public List<EventoResponse> proximos(MembroBanda membro, int quantos) {
        return montar(membro, eventoRepository.findByBandaIdAndFimAfterOrderByInicioAscIdAsc(membro.getBanda().getId(), agora(), Limit.of(quantos)));
    }

    @Transactional(readOnly = true)
    public ConflitoResponse conflitos(Long bandaId, LocalDateTime inicio, LocalDateTime fim, Long ignorar) {
        autorizacao.exigirModulo(bandaId, MODULO);
        exigirPeriodo(inicio, fim);
        boolean mesmaBanda = eventoRepository.listar(bandaId, inicio, fim).stream().anyMatch(e -> !e.getId().equals(ignorar));
        return new ConflitoResponse(mesmaBanda, eventoRepository.ocupados(bandaId, inicio, fim));
    }

    @Transactional
    public Evento criar(Long bandaId, EventoRequest dados) {
        autorizacao.exigirModulo(bandaId, MODULO);
        exigirPeriodo(dados.inicio(), dados.fim());
        MembroBanda autor = autorizacao.exigirMembro(bandaId);
        LocalDate dia = dados.inicio().toLocalDate();
        var datas = new TreeSet<>(dados.datas() == null || dados.datas().isEmpty() ? List.of(dia) : dados.datas());
        if (datas.first().isBefore(dia) || datas.last().isAfter(dia.plusYears(1))) throw ApiException.invalido("Escolha até quando o compromisso se repete, em no máximo um ano.");
        if (eventoRepository.countByBandaId(bandaId) + datas.size() > POR_BANDA) throw ApiException.conflito("A banda já tem 5 mil compromissos. Exclua os antigos para criar outro.");
        UUID serie = datas.size() == 1 ? null : UUID.randomUUID();
        List<Evento> eventos = datas.stream().map(data -> {
            Evento evento = new Evento();
            evento.setBanda(autor.getBanda());
            evento.setCriadoPor(autor.getUsuario());
            evento.setSerie(serie);
            preencher(evento, dados);
            evento.setInicio(data.atTime(dados.inicio().toLocalTime()));
            evento.setFim(evento.getInicio().plus(Duration.between(dados.inicio(), dados.fim())));
            evento.setLembreteEnviado(dispensaLembrete(evento, dados));
            return evento;
        }).toList();
        eventoRepository.saveAll(eventos);
        historico.doEvento(Tipo.EVENTO_CRIADO, eventos.getFirst(), null, Map.of(), campos(eventos.getFirst(), eventos.size()));
        avisos.evento(Aviso.Tipo.EVENTO_NOVO, eventos.getFirst());
        if (Boolean.TRUE.equals(dados.avisar())) aviso.novo(eventos.getFirst(), eventos.size(), datas.last());
        return eventos.getFirst();
    }

    // Quem acabou de receber o e-mail do compromisso de hoje ou de amanhã não precisa de outro logo depois
    private static boolean dispensaLembrete(Evento evento, EventoRequest dados) {
        return Boolean.TRUE.equals(dados.avisar()) && evento.getInicio().toLocalDate().isBefore(agora().toLocalDate().plusDays(2));
    }

    @Transactional
    public void atualizar(Long id, EventoRequest dados, Alcance alcance) {
        Evento alvo = carregarParaEditar(id);
        exigirPeriodo(dados.inicio(), dados.fim());
        var camposAntes = campos(alvo, 1);
        int versao = EventoResponse.versao(alvo);
        LocalDateTime antes = alvo.getInicio(), fimAntes = alvo.getFim();
        String localAntes = alvo.getLocal();
        boolean mudouHorario = !antes.equals(dados.inicio()) || !alvo.getFim().equals(dados.fim());
        long dias = ChronoUnit.DAYS.between(antes.toLocalDate(), dados.inicio().toLocalDate());
        LocalTime hora = dados.inicio().toLocalTime();
        Duration duracao = Duration.between(dados.inicio(), dados.fim());

        boolean mudouLocal = !Objects.equals(alvo.getLocal(), Campos.limpar(dados.local()));
        LocalTime chegadaAntes = alvo.getChegada(), passagemAntes = alvo.getPassagem();
        List<Evento> eventos = noAlcance(alvo, alcance);
        if (dias != 0) {
            financeiro.remarcar(eventos, dias);
            for (Negociacao n : negociacaoRepository.findByEventoIdIn(eventos.stream().map(Evento::getId).toList())) n.setDia(n.getEvento().getInicio().toLocalDate().plusDays(dias));
        }
        for (Evento evento : eventos) {
            preencher(evento, dados);
            // Data remarcada à parte não volta para o horário da série só porque o nome mudou.
            if (!mudouHorario) continue;
            evento.setInicio(evento.getInicio().toLocalDate().plusDays(dias).atTime(hora));
            evento.setFim(evento.getInicio().plus(duracao));
            evento.setLembreteEnviado(dispensaLembrete(evento, dados));
            evento.setCobradoEm(null);
        }
        Campos.exigirVersao(dados.versao(), versao, EventoResponse.versao(alvo));
        historico.doEvento(Tipo.EVENTO_MUDADO, alvo, null, camposAntes, campos(alvo, camposAntes.equals(campos(alvo, 1)) ? 1 : eventos.size()));
        // Quem disse "vou" em um horário precisa responder de novo no outro.
        if (mudouHorario) presencaRepository.apagarDosEventos(eventos.stream().map(Evento::getId).toList());
        boolean mudouChegada = !Objects.equals(chegadaAntes, alvo.getChegada()) || !Objects.equals(passagemAntes, alvo.getPassagem());
        if (mudouHorario || mudouLocal || mudouChegada) avisos.evento(Aviso.Tipo.EVENTO_MUDOU, alvo);
        if (Boolean.TRUE.equals(dados.avisar())) aviso.mudou(alvo, eventos.size() > 1, antes, fimAntes, localAntes);
    }

    @Transactional
    public void excluir(Long id, Alcance alcance, boolean avisar) {
        Evento alvo = carregarParaEditar(id);
        List<Evento> eventos = noAlcance(alvo, alcance);
        historico.doEvento(Tipo.EVENTO_EXCLUIDO, alvo, null, campos(alvo, eventos.size()), Map.of());
        avisos.eventosExcluidos(alvo.getBanda(), eventos.stream().map(Evento::getId).toList());
        avisos.evento(Aviso.Tipo.EVENTO_CANCELADO, alvo);
        if (avisar) aviso.cancelado(alvo, eventos.size() > 1);
        eventoRepository.deleteAllInBatch(eventos);
    }

    @Transactional
    public void responder(Long id, Presenca.Resposta resposta) {
        Evento evento = carregar(id);
        MembroBanda membro = autorizacao.exigirMembro(evento.getBanda().getId());
        if (evento.getFim().isBefore(agora())) throw ApiException.conflito("Este compromisso já passou.");
        Presenca presenca = presencaRepository.findByEventoIdAndMembroId(id, membro.getId()).orElseGet(Presenca::new);
        presenca.setEvento(evento);
        presenca.setMembro(membro);
        presenca.setResposta(resposta);
        presencaRepository.save(presenca);
        avisos.presenca(evento, resposta);
    }

    // Só para quem ainda não respondeu, uma vez por dia
    @Transactional
    public void cobrar(Long id) {
        Evento evento = carregarParaEditar(id);
        if (evento.getFim().isBefore(agora())) throw ApiException.conflito("Este compromisso já passou.");
        LocalDate hoje = agora().toLocalDate();
        if (hoje.equals(evento.getCobradoEm())) throw ApiException.conflito("O lembrete de hoje já foi enviado.");
        evento.setCobradoEm(hoje);
        var responderam = presencaRepository.findByEventoIdIn(List.of(id)).stream().map(p -> p.getMembro().getId()).collect(Collectors.toSet());
        avisos.cobranca(evento, m -> !responderam.contains(m.getId()));
    }

    // Datas só aparece quando a mudança valeu para mais de uma.
    private static Map<String, String> campos(Evento e, int datas) {
        return HistoricoService.campos("tipoEvento", e.getTipo(), "nome", e.getTitulo(), "inicio", e.getInicio(), "fim", e.getFim(), "chegada", e.getChegada(), "passagem", e.getPassagem(), "local", e.getLocal(),
                "observacao", e.getDescricao(), "publico", e.isPublico(), "datas", datas > 1 ? datas : null);
    }

    static LocalDateTime agora() {
        return LocalDateTime.now(FUSO);
    }

    private List<EventoResponse> montar(MembroBanda eu, List<Evento> eventos) {
        if (eventos.isEmpty()) return List.of();
        boolean cuida = autorizacao.podeVer(eu, MODULO);
        List<MembroBanda> membros = cuida ? membroRepository.findByBandaIdOrderById(eu.getBanda().getId()) : List.of();
        Map<Long, Map<Long, Presenca.Resposta>> respostas = presencaRepository.findByEventoIdIn(eventos.stream().map(Evento::getId).toList()).stream()
                .collect(Collectors.groupingBy(p -> p.getEvento().getId(), Collectors.toMap(p -> p.getMembro().getId(), Presenca::getResposta)));
        Map<Long, Long> musicas = eventoRepository.contarMusicas(eventos.stream().map(Evento::getId).toList()).stream()
                .collect(Collectors.toMap(EventoRepository.Contagem::getEventoId, EventoRepository.Contagem::getTotal));
        return eventos.stream().map(e -> {
            var doEvento = respostas.getOrDefault(e.getId(), Map.of());
            return new EventoResponse(e.getId(), e.getBanda().getId(), e.getTipo(), e.getTitulo(), e.getInicio(), e.getFim(), e.getLocal(), e.getDescricao(),
                    e.getSerie() != null, e.isPublico(), doEvento.get(eu.getId()), doEvento.values().stream().filter(Presenca.Resposta.VOU::equals).count(),
                    musicas.getOrDefault(e.getId(), 0L),
                    cuida ? membros.stream().map(m -> new EventoResponse.Pessoa(m.getUsuario().getNome(), m.getUsuario().getFoto(), doEvento.get(m.getId()))).toList() : null,
                    agora().toLocalDate().equals(e.getCobradoEm()), e.getChegada(), e.getPassagem(), EventoResponse.versao(e));
        }).toList();
    }

    List<Evento> paraExcluir(Long id, Alcance alcance) {
        return noAlcance(carregarParaEditar(id), alcance);
    }

    private List<Evento> noAlcance(Evento alvo, Alcance alcance) {
        return alcance == Alcance.UM || alvo.getSerie() == null ? List.of(alvo)
                : eventoRepository.findBySerieAndInicioGreaterThanEqualOrderByInicio(alvo.getSerie(), alvo.getInicio());
    }

    private void preencher(Evento evento, EventoRequest dados) {
        evento.setTipo(dados.tipo());
        evento.setTitulo(Campos.limpar(dados.titulo()));
        evento.setLocal(Campos.limpar(dados.local()));
        evento.setDescricao(Campos.limpar(dados.descricao()));
        boolean show = dados.tipo() == Evento.Tipo.SHOW;
        evento.setChegada(show ? dados.chegada() : null);
        evento.setPassagem(show ? dados.passagem() : null);
        Campos.seInformado(dados.publico(), evento::setPublico);
    }

    private static void exigirPeriodo(LocalDateTime inicio, LocalDateTime fim) {
        Campos.data(inicio.toLocalDate());
        if (!fim.isAfter(inicio)) throw ApiException.invalido("O fim deve ser depois do começo.");
        if (fim.isAfter(inicio.plusDays(7))) throw ApiException.invalido("O compromisso pode durar até 7 dias.");
    }

    private Evento carregarParaEditar(Long id) {
        Evento evento = carregar(id);
        autorizacao.exigirModulo(evento.getBanda().getId(), MODULO);
        return evento;
    }

    Evento carregarDaMinhaBanda(Long id) {
        Evento evento = carregar(id);
        autorizacao.exigirMembro(evento.getBanda().getId());
        return evento;
    }

    private Evento carregar(Long id) {
        return eventoRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Compromisso não encontrado."));
    }
}
