package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.PerfilGestorCompletoResponseDTO;
import com.musicMakers.Projeto.domain.dto.PerfilGestorUpdateDTO;
import com.musicMakers.Projeto.domain.entity.PerfilGestor;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.repository.PerfilGestorRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PerfilGestorService {

    private final PerfilGestorRepository perfilRepository;
    private final DadosUsuarioService dadosUsuario;
    private final AutorizacaoService autorizacao;

    public PerfilGestorCompletoResponseDTO buscar(Long usuarioId) {
        autorizacao.exigirProprioUsuario(usuarioId);
        return PerfilGestorCompletoResponseDTO.fromEntities(autorizacao.usuarioAtual(), perfilRepository.findByUsuarioId(usuarioId));
    }

    @Transactional
    public PerfilGestorCompletoResponseDTO salvar(Long usuarioId, PerfilGestorUpdateDTO dados) {
        autorizacao.exigirProprioUsuario(usuarioId);
        Usuario usuario = dadosUsuario.atualizar(usuarioId, dados.getNome(), dados.getUsername(), dados.getCorAvatar());
        PerfilGestor perfil = Optional.ofNullable(perfilRepository.findByUsuarioId(usuarioId)).orElseGet(PerfilGestor::new);
        perfil.setUsuario(usuario);
        Campos.seInformado(dados.getWhatsapp(), perfil::setWhatsapp);
        Campos.seInformado(dados.getEstado(), perfil::setEstado);
        Campos.seInformado(dados.getCidade(), perfil::setCidade);
        Campos.seInformado(dados.getNomeProdutora(), perfil::setNomeProdutora);
        Campos.seInformado(dados.getTempoExperienciaGestao(), perfil::setTempoExperienciaGestao);
        Campos.seInformado(dados.getGenerosMusicais(), perfil::setGenerosMusicais);
        Campos.seInformado(dados.getBio(), perfil::setBio);
        Campos.seInformado(dados.getLinksProfissionais(), perfil::setLinksProfissionais);
        return PerfilGestorCompletoResponseDTO.fromEntities(usuario, perfilRepository.save(perfil));
    }
}
