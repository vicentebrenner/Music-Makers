package com.musicMakers.Projeto.domain.dto;

public record StatusResponse(Long id, String nome, String username, String email, String corAvatar, String tipoUsuario,
                             Long membroId, Long bandaId, boolean gestor, long convitesPendentes, String tema, String idioma,
                             boolean pronto, boolean demonstracao) {
}
