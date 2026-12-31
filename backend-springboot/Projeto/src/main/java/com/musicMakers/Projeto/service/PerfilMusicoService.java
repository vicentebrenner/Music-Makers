package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.PerfilCompletoResponseDTO;
import com.musicMakers.Projeto.domain.dto.PerfilUpdateDTO;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PerfilMusicoService {

    private final PerfilMusicoRepository perfilRepository;
    private final UsuarioRepository usuarioRepository;
    private final AutorizacaoService autorizacao;

    public PerfilCompletoResponseDTO buscar(Long usuarioId) {
        autorizacao.exigirProprioUsuario(usuarioId);
        return PerfilCompletoResponseDTO.de(autorizacao.usuarioAtual().getUsername(), carregar(usuarioId));
    }

    @Transactional
    public PerfilCompletoResponseDTO salvar(Long usuarioId, PerfilUpdateDTO dados) {
        autorizacao.exigirProprioUsuario(usuarioId);
        Usuario usuario = usuarioRepository.findById(usuarioId).orElseThrow();
        Campos.seInformado(dados.username(), texto -> {
            String username = Campos.endereco(texto);
            if (username != null && usuarioRepository.existsByUsernameIgnoreCaseAndIdNot(username, usuarioId)) {
                throw ApiException.conflito("Este nome de usuário já está em uso.");
            }
            usuario.setUsername(username);
        });
        PerfilMusico perfil = carregar(usuarioId);
        perfil.setUsuario(usuario);
        Campos.seInformado(dados.instrumentosPrincipais(), perfil::setInstrumentosPrincipais);
        Campos.seInformado(dados.nivelHabilidade(), perfil::setNivelHabilidade);
        Campos.seInformado(dados.generosMusicais(), perfil::setGenerosMusicais);
        Campos.seInformado(dados.cidade(), perfil::setCidade);
        Campos.seInformado(dados.estado(), perfil::setEstado);
        Campos.seInformado(dados.biografia(), perfil::setBiografia);
        Campos.seInformado(dados.whatsapp(), perfil::setWhatsapp);
        Campos.seInformado(dados.publico(), perfil::setPublico);
        Campos.seInformado(dados.mostraEmail(), perfil::setMostraEmail);
        Campos.seInformado(dados.mostraWhatsapp(), perfil::setMostraWhatsapp);
        Campos.seInformado(dados.avisaVagas(), perfil::setAvisaVagas);
        Campos.seInformado(dados.cor(), c -> perfil.setCor(Campos.limpar(c)));
        Campos.seInformado(dados.linkVideos(), v -> perfil.setLinkVideos(Campos.videos(v)));
        if (perfil.isPublico() && perfil.isBloqueado()) throw ApiException.acessoNegado("Este conteúdo foi retirado do ar pela equipe do app. Dúvidas? Escreva para contato@vicentebrenner.com.");
        if (perfil.isPublico() && usuario.getUsername() == null) throw ApiException.invalido("Escolha um @usuário para ligar sua página.");
        return PerfilCompletoResponseDTO.de(usuario.getUsername(), perfilRepository.save(perfil));
    }

    private PerfilMusico carregar(Long usuarioId) {
        return Optional.ofNullable(perfilRepository.findByUsuarioId(usuarioId)).orElseGet(PerfilMusico::new);
    }
}
