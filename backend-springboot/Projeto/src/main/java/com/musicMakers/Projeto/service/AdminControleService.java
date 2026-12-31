package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Aviso;
import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.LinkEmail;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.repository.VagaRepository;
import com.musicMakers.Projeto.service.AdminService.Acao;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

// Nada aqui apaga conta, página ou vaga, e cada ação fica no registro.
@Service
@RequiredArgsConstructor
public class AdminControleService {

    public enum Publico { MUSICO, BANDA, VAGA }

    private final UsuarioRepository usuarioRepository;
    private final PerfilMusicoRepository perfilRepository;
    private final BandaRepository bandaRepository;
    private final VagaRepository vagaRepository;
    private final MembroBandaRepository membroRepository;
    private final AdminService admin;
    private final SessaoService sessoes;
    private final LinkEmailService links;
    private final AvisoService avisos;
    private final DenunciaService denuncias;
    private final AdminDadosService dados;

    @Transactional
    public void suspender(String quem, Long id, boolean suspensa) {
        Usuario usuario = conta(id);
        if (admin.ehAdmin(usuario.getEmail())) throw ApiException.conflito("Conta de admin não pode ser suspensa.");
        if (usuario.isSuspensa() == suspensa) return;
        usuario.setSuspensa(suspensa);
        if (suspensa) sessoes.encerrarTodas(id);
        admin.registrar(quem, suspensa ? Acao.SUSPENDEU : Acao.REATIVOU, id, null);
    }

    @Transactional
    public void encerrarSessoes(String quem, Long id) {
        sessoes.encerrarTodas(conta(id).getId());
        admin.registrar(quem, Acao.ENCERROU_SESSOES, id, null);
    }

    @Transactional
    public void reenviarConfirmacao(String quem, Long id) {
        Usuario usuario = conta(id);
        if (usuario.isEmailVerificado()) throw ApiException.conflito("Este e-mail já foi confirmado.");
        if (!links.enviar(usuario, LinkEmail.Tipo.VERIFICAR)) throw ApiException.conflito("Um e-mail acabou de ser enviado. Aguarde um minuto.");
        admin.registrar(quem, Acao.REENVIOU_CONFIRMACAO, id, null);
    }

    // Liberar só devolve a escolha ao dono: quem liga a página ou reabre a vaga é ele.
    @Transactional
    public void bloquear(String quem, Publico tipo, Long id, boolean bloqueio) {
        Acao acao = bloqueio ? Acao.TIROU_DO_AR : Acao.LIBEROU;
        if (bloqueio) denuncias.resolver(tipo, id);
        switch (tipo) {
            case MUSICO -> {
                var perfil = perfilRepository.findById(id).orElseThrow(AdminControleService::naoEncontrado);
                if (perfil.isBloqueado() == bloqueio) return;
                perfil.setBloqueado(bloqueio);
                if (bloqueio) perfil.setPublico(false);
                Usuario dono = perfil.getUsuario();
                if (bloqueio) avisos.doApp(Aviso.Tipo.FORA_DO_AR, "@" + dono.getUsername(), List.of(dono));
                admin.registrar(quem, acao, dono.getId(), null);
            }
            case BANDA -> {
                Banda banda = bandaRepository.findById(id).orElseThrow(AdminControleService::naoEncontrado);
                if (banda.isBloqueada() == bloqueio) return;
                banda.setBloqueada(bloqueio);
                if (bloqueio) banda.setPublica(false);
                if (bloqueio) avisos.doApp(Aviso.Tipo.FORA_DO_AR, banda.getNome(), gestores(banda));
                admin.registrar(quem, acao, null, banda.getNome());
            }
            case VAGA -> {
                var vaga = vagaRepository.findById(id).orElseThrow(AdminControleService::naoEncontrado);
                if (vaga.isBloqueada() == bloqueio) return;
                vaga.setBloqueada(bloqueio);
                if (bloqueio) vaga.setStatus("PAUSADA");
                if (bloqueio) avisos.doApp(Aviso.Tipo.FORA_DO_AR, vaga.getTitulo(), gestores(vaga.getBanda()));
                admin.registrar(quem, acao, null, vaga.getTitulo());
            }
        }
    }

    @Transactional
    public void arquivarDenuncia(String quem, Long id) {
        if (denuncias.arquivar(id)) admin.registrar(quem, Acao.ARQUIVOU_DENUNCIA, null, "nº " + id);
    }

    @Transactional
    public List<AdminDadosService.Conta> exportar(String quem) {
        admin.registrar(quem, Acao.EXPORTOU, null, null);
        return dados.todasAsContas();
    }

    @Transactional(readOnly = true)
    public int alcance() {
        return usuarioRepository.paraAvisar().size();
    }

    @Transactional
    public int avisarTodos(String quem, String texto, String ingles) {
        var pessoas = usuarioRepository.paraAvisar();
        var porIdioma = pessoas.stream().collect(Collectors.partitioningBy(p -> "en".equals(p.getIdioma())));
        avisos.doApp(Aviso.Tipo.COMUNICADO, texto.trim(), porIdioma.get(false));
        avisos.doApp(Aviso.Tipo.COMUNICADO, ingles.trim(), porIdioma.get(true));
        admin.registrar(quem, Acao.AVISOU, null, texto.trim());
        return pessoas.size();
    }

    private Usuario conta(Long id) {
        return usuarioRepository.findById(id).filter(u -> !u.isDemonstracao()).orElseThrow(AdminControleService::naoEncontrado);
    }

    private List<Usuario> gestores(Banda banda) {
        return membroRepository.findByBandaIdOrderById(banda.getId()).stream().filter(m -> m.ehGestor()).map(MembroBanda::getUsuario).toList();
    }

    private static ApiException naoEncontrado() {
        return ApiException.naoEncontrado("Endereço não encontrado.");
    }
}
