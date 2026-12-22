package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Usuario;

public record UsuarioResumo(Long id, String nome, String username) {

    public static UsuarioResumo de(Usuario u) {
        return new UsuarioResumo(u.getId(), u.getNome(), u.getUsername());
    }
}
