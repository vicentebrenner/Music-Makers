package com.musicMakers.Projeto.security;

import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PermissaoMembroRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AutorizacaoService {

    private final MembroBandaRepository membroRepository;
    private final PermissaoMembroRepository permissaoRepository;

    // Vazio nas páginas públicas, quando quem visita não tem conta aberta.
    public Optional<Usuario> usuarioOpcional() {
        var autenticacao = SecurityContextHolder.getContext().getAuthentication();
        return autenticacao != null && autenticacao.getPrincipal() instanceof Usuario usuario ? Optional.of(usuario) : Optional.empty();
    }

    public Usuario usuarioAtual() {
        return usuarioOpcional().orElseThrow(() -> ApiException.naoAutenticado("Faça login para continuar."));
    }

    public void exigirProprioUsuario(Long usuarioId) {
        if (!usuarioAtual().getId().equals(usuarioId)) {
            throw ApiException.acessoNegado("Você não tem permissão para acessar este recurso.");
        }
    }

    public void exigirQueOrganize() {
        if (!"GESTOR".equals(usuarioAtual().getTipoUsuario()) && !membroRepository.existsByUsuarioIdAndGestorTrue(usuarioAtual().getId())) {
            throw ApiException.acessoNegado("Disponível apenas para gestores.");
        }
    }

    public Usuario exigirContaGestor() {
        Usuario usuario = usuarioAtual();
        if (!"GESTOR".equals(usuario.getTipoUsuario())) throw ApiException.acessoNegado("Disponível apenas para contas de gestor.");
        return usuario;
    }

    public MembroBanda exigirMembro(Long bandaId) {
        return membroRepository.findByBandaIdAndUsuarioId(bandaId, usuarioAtual().getId())
                .orElseThrow(() -> ApiException.acessoNegado("Você não é membro desta banda."));
    }

    public void exigirGestor(Long bandaId) {
        if (!ehGestor(exigirMembro(bandaId))) throw ApiException.acessoNegado("Apenas o gestor da banda pode realizar esta ação.");
    }

    public MembroBanda exigirDono(Long bandaId) {
        MembroBanda membro = exigirMembro(bandaId);
        if (!membro.isDono()) throw ApiException.acessoNegado("Apenas o dono da banda pode realizar esta ação.");
        return membro;
    }

    public void exigirModulo(Long bandaId, String modulo) {
        if (!podeVer(exigirMembro(bandaId), modulo)) throw ApiException.acessoNegado("Peça ao gestor acesso a este módulo.");
    }

    public boolean podeVer(MembroBanda membro, String modulo) {
        return ehGestor(membro) || permissaoRepository.existsByMembroBandaIdAndModuloAndPermitidoTrue(membro.getId(), modulo);
    }

    public boolean ehGestor(MembroBanda membro) {
        return membro.ehGestor();
    }
}
