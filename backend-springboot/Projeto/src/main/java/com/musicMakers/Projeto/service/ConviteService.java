package com.musicMakers.Projeto.service;

import java.util.Map;
import java.util.stream.Stream;
import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.repository.BloqueioRepository;
import com.musicMakers.Projeto.domain.dto.ConviteAbertoResponse;
import com.musicMakers.Projeto.domain.dto.ConviteRequest;
import com.musicMakers.Projeto.domain.dto.ConviteResponse;
import com.musicMakers.Projeto.domain.dto.LinkConviteResponse;
import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.ConviteBanda;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.ConviteBandaRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.repository.VagaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.security.LimiteTentativas;
import com.musicMakers.Projeto.security.TokenAleatorio;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ConviteService {

    private static final String PENDENTE = "PENDENTE";
    private static final int TAMANHO_FUNCAO = 100;
    private static final int DIAS_DO_LINK = 7;

    private final ConviteBandaRepository conviteRepository;
    private final BandaRepository bandaRepository;
    private final PerfilMusicoRepository perfilRepository;
    private final MembroBandaRepository membroRepository;
    private final AvisoService avisos;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;
    private final BloqueioRepository bloqueioRepository;
    private final AdminService admin;
    private final UsuarioService usuarios;
    private final VagaService vagas;
    private final VagaRepository vagaRepository;
    private final LimiteTentativas limite;

    public List<ConviteResponse> listarPendentes() {
        return conviteRepository.pendentes(autorizacao.usuarioAtual().getId())
                .stream().map(ConviteResponse::de).toList();
    }

    public List<ConviteResponse> listarEnviados(Long bandaId) {
        autorizacao.exigirModulo(bandaId, "membros");
        return conviteRepository.findByBandaIdOrderById(bandaId).stream().map(ConviteResponse::de).toList();
    }

    @Transactional
    public ConviteResponse enviar(ConviteRequest dados) {
        autorizacao.exigirGestor(dados.bandaId());
        limite.registrarConvite(autorizacao.usuarioAtual().getId());
        Usuario convidado = achados(dados).filter(u -> u.getId().equals(dados.usuarioConvidadoId())).findFirst()
                .orElseThrow(() -> ApiException.naoEncontrado("Músico não encontrado."));
        Banda banda = bandaRepository.travar(dados.bandaId());
        if (membroRepository.existsByBandaIdAndUsuarioId(dados.bandaId(), convidado.getId())) {
            throw ApiException.conflito("Este músico já é integrante da sua banda.");
        }
        if (conviteRepository.existsByBandaIdAndUsuarioConvidadoIdAndStatus(dados.bandaId(), convidado.getId(), PENDENTE)) {
            throw ApiException.conflito("Já existe um convite pendente para este músico.");
        }
        ConviteBanda convite = criar(banda, convidado);
        // Para a banda parece um convite normal: quem bloqueou não é avisado, e a banda não fica sabendo
        if (!bloqueioRepository.existsByUsuarioIdAndBandaId(convidado.getId(), dados.bandaId()) && !bloqueioRepository.entre(convidado.getId(), convite.getUsuarioGestor().getId())) {
            avisos.convite(convite.getBanda(), convidado);
        }
        return ConviteResponse.de(convite);
    }

    // Só dá para convidar quem se consegue ver: assim ninguém descobre nomes testando números
    private Stream<Usuario> achados(ConviteRequest dados) {
        if (dados.vagaId() == null) return usuarios.achar(dados.busca()).stream();
        return vagas.listarPorBanda(dados.bandaId()).stream().filter(v -> v.id().equals(dados.vagaId()))
                .flatMap(v -> vagas.compativeis(v.id()).stream()).map(PerfilMusico::getUsuario);
    }

    // Quem foi aprovado em uma vaga já pode ter convite ou estar na banda.
    void garantir(Banda banda, Usuario convidado) {
        bandaRepository.travar(banda.getId());
        if (membroRepository.existsByBandaIdAndUsuarioId(banda.getId(), convidado.getId())
                || conviteRepository.existsByBandaIdAndUsuarioConvidadoIdAndStatus(banda.getId(), convidado.getId(), PENDENTE)) return;
        criar(banda, convidado);
    }

    private ConviteBanda criar(Banda banda, Usuario convidado) {
        exigirDoTeste(banda, convidado);
        ConviteBanda convite = new ConviteBanda();
        convite.setBanda(banda);
        convite.setUsuarioGestor(autorizacao.usuarioAtual());
        convite.setUsuarioConvidado(convidado);
        historico.daPessoa(Tipo.CONVITE_ENVIADO, banda, convidado, null, Map.of(), Map.of());
        return conviteRepository.save(convite);
    }

    @Transactional
    public MembroBanda aceitar(Long id) {
        ConviteBanda convite = responder(id, "ACEITO");
        Long usuarioId = convite.getUsuarioConvidado().getId();
        if (membroRepository.existsByBandaIdAndUsuarioId(convite.getBanda().getId(), usuarioId)) {
            throw ApiException.conflito("Você já faz parte desta banda.");
        }
        return entrar(convite.getBanda(), convite.getUsuarioConvidado());
    }

    @Transactional(readOnly = true)
    public LinkConviteResponse link(Long bandaId) {
        autorizacao.exigirGestor(bandaId);
        Banda banda = bandaRepository.findById(bandaId).orElseThrow();
        boolean vale = banda.getConviteExpira() != null && banda.getConviteExpira().isAfter(LocalDateTime.now());
        return vale ? new LinkConviteResponse(banda.getConviteToken(), banda.getConviteExpira()) : new LinkConviteResponse(null, null);
    }

    // Criar de novo troca o endereço, e o antigo para de funcionar.
    @Transactional
    public LinkConviteResponse criarLink(Long bandaId) {
        autorizacao.exigirGestor(bandaId);
        Banda banda = bandaRepository.findById(bandaId).orElseThrow();
        banda.setConviteToken(TokenAleatorio.novo());
        banda.setConviteDe(autorizacao.usuarioAtual());
        banda.setConviteExpira(LocalDateTime.now().plusDays(DIAS_DO_LINK));
        historico.registrar(Tipo.LINK_CRIADO, banda, null, Map.of(), Map.of());
        return new LinkConviteResponse(banda.getConviteToken(), banda.getConviteExpira());
    }

    @Transactional
    public void desligarLink(Long bandaId) {
        autorizacao.exigirGestor(bandaId);
        Banda banda = bandaRepository.findById(bandaId).orElseThrow();
        desligarLink(banda);
        historico.registrar(Tipo.LINK_DESLIGADO, banda, null, Map.of(), Map.of());
    }

    static void desligarLink(Banda banda) {
        banda.setConviteToken(null);
        banda.setConviteExpira(null);
        banda.setConviteDe(null);
    }

    @Transactional(readOnly = true)
    public ConviteAbertoResponse abrirLink(String token) {
        Banda b = bandaDoLink(token);
        boolean jaParticipa = autorizacao.usuarioOpcional().filter(u -> membroRepository.existsByBandaIdAndUsuarioId(b.getId(), u.getId())).isPresent();
        return new ConviteAbertoResponse(b.getNome(), b.getGeneroMusical(), b.getCidade(), b.getEstado(), b.getFoto(), b.getCor(),
                b.getConviteDe() == null ? null : b.getConviteDe().getNome(), b.getConviteExpira(), jaParticipa);
    }

    @Transactional
    public MembroBanda entrarPeloLink(String token) {
        Banda banda = bandaDoLink(token);
        Usuario usuario = autorizacao.usuarioAtual();
        if (membroRepository.existsByBandaIdAndUsuarioId(banda.getId(), usuario.getId())) throw ApiException.conflito("Você já faz parte desta banda.");
        return entrar(banda, usuario);
    }

    private Banda bandaDoLink(String token) {
        return bandaRepository.findByConviteTokenAndConviteExpiraAfter(token, LocalDateTime.now())
                .orElseThrow(() -> ApiException.naoEncontrado("Este convite não é mais válido. Peça outro para a banda."));
    }

    // Gente de verdade não recebe convite de uma banda fictícia
    private void exigirDoTeste(Banda banda, Usuario pessoa) {
        if (banda.getTesteDe() != null && !admin.ehAdmin(pessoa.getEmail())) throw ApiException.conflito("Na Banda de Teste só entra quem cuida do app.");
    }

    private MembroBanda entrar(Banda banda, Usuario usuario) {
        exigirDoTeste(banda, usuario);
        // Duas pessoas entrando juntas: a segunda conta com a primeira para fechar a vaga
        bandaRepository.travar(banda.getId());
        conviteRepository.aceitarPendentes(banda.getId(), usuario.getId(), LocalDateTime.now());
        PerfilMusico perfil = perfilRepository.findByUsuarioId(usuario.getId());
        String instrumentos = perfil == null ? null : perfil.getInstrumentosPrincipais();

        MembroBanda membro = new MembroBanda();
        membro.setBanda(banda);
        membro.setUsuario(usuario);
        membro.setGestor(false);
        membro.setFuncao(instrumentos == null || instrumentos.isBlank() ? "Músico"
                : instrumentos.substring(0, Math.min(instrumentos.length(), TAMANHO_FUNCAO)));
        avisos.conviteRespondido(banda, true);
        historico.registrar(Tipo.INTEGRANTE_ENTROU, banda, null, Map.of(), Map.of());
        membroRepository.save(membro);
        vagaRepository.fecharPreenchidas(banda.getId(), usuario.getId());
        return membro;
    }

    @Transactional
    public void recusar(Long id) {
        Banda banda = responder(id, "RECUSADO").getBanda();
        avisos.conviteRespondido(banda, false);
        historico.registrar(Tipo.CONVITE_RECUSADO, banda, null, Map.of(), Map.of());
    }

    @Transactional
    public void cancelar(Long id) {
        ConviteBanda convite = carregar(id);
        autorizacao.exigirGestor(convite.getBanda().getId());
        exigirPendente(convite);
        avisos.conviteCancelado(convite.getBanda(), convite.getUsuarioConvidado());
        historico.daPessoa(Tipo.CONVITE_CANCELADO, convite.getBanda(), convite.getUsuarioConvidado(), null, Map.of(), Map.of());
        conviteRepository.delete(convite);
    }

    private ConviteBanda responder(Long id, String status) {
        ConviteBanda convite = carregar(id);
        autorizacao.exigirProprioUsuario(convite.getUsuarioConvidado().getId());
        exigirPendente(convite);
        convite.setStatus(status);
        convite.setDataResposta(LocalDateTime.now());
        return convite;
    }

    private void exigirPendente(ConviteBanda convite) {
        if (!PENDENTE.equals(convite.getStatus())) throw ApiException.conflito("Este convite já foi respondido.");
    }

    private ConviteBanda carregar(Long id) {
        return conviteRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Convite não encontrado."));
    }
}
