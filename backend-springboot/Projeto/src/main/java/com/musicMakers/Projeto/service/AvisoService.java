package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.AvisosResponse;
import com.musicMakers.Projeto.domain.entity.*;
import com.musicMakers.Projeto.domain.entity.Aviso.Tipo;
import com.musicMakers.Projeto.repository.AvisoRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.data.domain.Limit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.function.Predicate;
import java.util.stream.Stream;

// Quem causou o aviso nunca recebe o próprio.
@Service
@RequiredArgsConstructor
public class AvisoService {

    private static final int NA_LISTA = 30;
    private static final Duration GUARDA = Duration.ofDays(90);

    private final AvisoRepository avisoRepository;
    private final MembroBandaRepository membroRepository;
    private final PerfilMusicoRepository perfilRepository;
    private final AutorizacaoService autorizacao;
    private final Push push;

    @Transactional(readOnly = true)
    public AvisosResponse listar() {
        var avisos = avisoRepository.findByUsuarioIdOrderByIdDesc(autorizacao.usuarioAtual().getId(), Limit.of(NA_LISTA)).stream()
                .map(AvisosResponse.AvisoItem::de).toList();
        return new AvisosResponse(avisos.stream().filter(a -> !a.lido()).count(), avisos);
    }

    @Transactional
    public void marcarLidos(Long ate) {
        avisoRepository.marcarLidos(autorizacao.usuarioAtual().getId(), ate);
    }

    @Transactional
    public void apagar(Long id) {
        avisoRepository.apagar(autorizacao.usuarioAtual().getId(), id);
    }

    @Transactional
    public void apagarTodos() {
        avisoRepository.apagar(autorizacao.usuarioAtual().getId(), null);
    }

    void convite(Banda banda, Usuario convidado) {
        enviar(Stream.of(convidado), novo(Tipo.CONVITE, banda));
    }

    void conviteCancelado(Banda banda, Usuario convidado) {
        avisoRepository.apagarNaoLidos(Tipo.CONVITE, banda.getId(), convidado.getId(), null, null);
    }

    void conviteRespondido(Banda banda, boolean aceito) {
        enviar(membros(banda, autorizacao::ehGestor), novo(aceito ? Tipo.CONVITE_ACEITO : Tipo.CONVITE_RECUSADO, banda));
    }

    void vagaNova(Vaga vaga) {
        enviar(perfilRepository.paraAvisar(vaga.getId(), Instant.now().minus(Duration.ofDays(1))).stream(), daVaga(Tipo.VAGA, vaga));
    }

    void candidatura(Vaga vaga) {
        apagarRepetido(Tipo.CANDIDATURA, vaga.getBanda(), vaga.getId());
        enviar(membros(vaga.getBanda(), autorizacao::ehGestor), daVaga(Tipo.CANDIDATURA, vaga));
    }

    void candidaturaRetirada(Vaga vaga) {
        apagarRepetido(Tipo.CANDIDATURA, vaga.getBanda(), vaga.getId());
    }

    void candidaturaAvaliada(Vaga vaga, Usuario musico, boolean aprovada) {
        enviar(Stream.of(musico), daVaga(aprovada ? Tipo.CANDIDATURA_APROVADA : Tipo.CANDIDATURA_RECUSADA, vaga));
    }

    void doApp(Tipo tipo, String assunto, List<Usuario> pessoas) {
        push.enviar(avisoRepository.saveAll(pessoas.stream().map(pessoa -> {
            Aviso aviso = new Aviso();
            aviso.setTipo(tipo);
            aviso.setAssunto(assunto);
            aviso.setUsuario(pessoa);
            return aviso;
        }).toList()));
    }

    void bandaPassada(Banda banda, Usuario novoDono) {
        enviar(Stream.of(novoDono), novo(Tipo.BANDA_PASSADA, banda));
    }

    void integranteSaiu(Banda banda, boolean comCache) {
        enviar(membros(banda, autorizacao::ehGestor), novo(comCache ? Tipo.SAIU_COM_CACHE : Tipo.INTEGRANTE_SAIU, banda));
    }

    // Quem avisa é o relógio: não há pessoa por trás
    void lembrete(Evento evento, List<Usuario> pessoas) {
        Aviso modelo = new Aviso();
        modelo.setTipo(Tipo.EVENTO_LEMBRETE);
        modelo.setBanda(evento.getBanda());
        enviar(pessoas.stream(), completar(modelo, evento));
    }

    // Também do relógio, e só para quem negocia. O nome do contratante não vai
    void negociacao(Tipo tipo, Negociacao negociacao) {
        Aviso modelo = new Aviso();
        modelo.setTipo(tipo);
        modelo.setBanda(negociacao.getBanda());
        modelo.setAlvoId(negociacao.getId());
        String passo = negociacao.getProximoPasso();
        modelo.setAssunto(tipo == Tipo.NEGOCIACAO_PASSO && passo != null ? passo + " (" + negociacao.getTitulo() + ")" : negociacao.getTitulo());
        enviar(membros(negociacao.getBanda(), m -> autorizacao.podeVer(m, NegociacaoService.MODULO)), modelo);
    }

    void evento(Tipo tipo, Evento evento) {
        if (evento.getFim().isBefore(EventoService.agora())) return;
        enviar(membros(evento.getBanda(), m -> true), doEvento(tipo, evento));
    }

    void cobranca(Evento evento, Predicate<MembroBanda> quem) {
        enviar(membros(evento.getBanda(), quem), doEvento(Tipo.EVENTO_COBRADO, evento));
    }

    void presenca(Evento evento, Presenca.Resposta resposta) {
        if (evento.getCriadoPor() == null) return;
        Long autor = evento.getCriadoPor().getId();
        apagarRepetido(Tipo.PRESENCA, evento.getBanda(), evento.getId());
        Aviso aviso = doEvento(Tipo.PRESENCA, evento);
        aviso.setResposta(resposta);
        enviar(membros(evento.getBanda(), m -> m.getUsuario().getId().equals(autor)), aviso);
    }

    void eventosExcluidos(Banda banda, List<Long> ids) {
        avisoRepository.apagarDosAlvos(banda.getId(), Set.of(Tipo.EVENTO_NOVO, Tipo.EVENTO_MUDOU, Tipo.EVENTO_LEMBRETE, Tipo.EVENTO_COBRADO, Tipo.PRESENCA), ids);
    }

    void vagaExcluida(Vaga vaga) {
        avisoRepository.apagarDosAlvos(vaga.getBanda().getId(), Set.of(Tipo.VAGA, Tipo.CANDIDATURA), List.of(vaga.getId()));
    }

    void negociacaoExcluida(Negociacao negociacao) {
        avisoRepository.apagarDosAlvos(negociacao.getBanda().getId(), Set.of(Tipo.NEGOCIACAO_PASSO, Tipo.NEGOCIACAO_PARADA), List.of(negociacao.getId()));
    }

    @Scheduled(fixedDelayString = "P1D", initialDelayString = "PT5M")
    @Transactional
    public void limpar() {
        avisoRepository.apagarAnterioresA(Instant.now().minus(GUARDA));
    }

    private void apagarRepetido(Tipo tipo, Banda banda, Long alvoId) {
        avisoRepository.apagarNaoLidos(tipo, banda.getId(), null, autorizacao.usuarioAtual().getId(), alvoId);
    }

    private Stream<Usuario> membros(Banda banda, Predicate<MembroBanda> quem) {
        return membroRepository.findByBandaIdOrderById(banda.getId()).stream().filter(quem).map(MembroBanda::getUsuario);
    }

    private Aviso novo(Tipo tipo, Banda banda) {
        Aviso aviso = new Aviso();
        aviso.setTipo(tipo);
        aviso.setBanda(banda);
        aviso.setPessoa(autorizacao.usuarioAtual());
        return aviso;
    }

    private Aviso daVaga(Tipo tipo, Vaga vaga) {
        Aviso aviso = novo(tipo, vaga.getBanda());
        aviso.setAlvoId(vaga.getId());
        aviso.setAssunto(vaga.getTitulo());
        return aviso;
    }

    private Aviso doEvento(Tipo tipo, Evento evento) {
        return completar(novo(tipo, evento.getBanda()), evento);
    }

    private static Aviso completar(Aviso aviso, Evento evento) {
        aviso.setAlvoId(evento.getId());
        aviso.setAssunto(evento.getTitulo() == null ? evento.getTipo().name() : evento.getTitulo());
        aviso.setQuando(evento.getInicio());
        return aviso;
    }

    private void enviar(Stream<Usuario> pessoas, Aviso modelo) {
        List<Aviso> avisos = pessoas.filter(p -> modelo.getPessoa() == null || !p.getId().equals(modelo.getPessoa().getId())).map(pessoa -> {
            Aviso aviso = new Aviso();
            BeanUtils.copyProperties(modelo, aviso);
            aviso.setUsuario(pessoa);
            return aviso;
        }).toList();
        push.enviar(avisoRepository.saveAll(avisos));
    }
}
