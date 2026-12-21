package com.musicMakers.Projeto.domain.dto;

public record LoginResponse(String token, Long id, String nome, String username, String corAvatar, String role,
                            Long membroId, Long bandaId, boolean gestor) {
}
