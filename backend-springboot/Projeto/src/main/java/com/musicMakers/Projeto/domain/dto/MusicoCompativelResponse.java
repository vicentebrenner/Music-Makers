package com.musicMakers.Projeto.domain.dto;

public record MusicoCompativelResponse(Long usuarioId, PerfilPublicoResponse perfil, CompatibilidadeResponse combina, boolean convidado) {
}
