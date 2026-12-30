package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Usuario;

public record UsuarioResumo(Long id, String nome, String username, String foto) {

    public static UsuarioResumo de(Usuario u) {
        return de(u, false);
    }

    // A foto só vai para quem não conhece a pessoa se a página dela for aberta
    public static UsuarioResumo de(Usuario u, boolean comFoto) {
        return new UsuarioResumo(u.getId(), u.getNome(), u.getUsername(), comFoto ? u.getFoto() : null);
    }
}
