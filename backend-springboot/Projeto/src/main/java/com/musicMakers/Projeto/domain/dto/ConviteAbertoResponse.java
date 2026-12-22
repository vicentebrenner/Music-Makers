package com.musicMakers.Projeto.domain.dto;

// O que vê quem abre o link de convite.
public record ConviteAbertoResponse(String banda, String generoMusical, String cidade, String estado, String foto, boolean jaParticipa) {
}
