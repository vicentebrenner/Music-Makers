package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
class DadosUsuarioService {

    private final UsuarioRepository usuarioRepository;

    @Transactional
    public Usuario atualizar(Long id, String nome, String username, String corAvatar) {
        Usuario usuario = usuarioRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Usuário não encontrado."));
        Campos.seInformado(nome, usuario::setNome);
        Campos.seInformado(corAvatar, usuario::setCorAvatar);
        if (username != null) {
            String novo = username.isBlank() ? null : username.trim();
            if (novo != null && usuarioRepository.existsByUsernameIgnoreCaseAndIdNot(novo, id)) {
                throw ApiException.conflito("Username já está em uso.");
            }
            usuario.setUsername(novo);
        }
        return usuario;
    }
}
