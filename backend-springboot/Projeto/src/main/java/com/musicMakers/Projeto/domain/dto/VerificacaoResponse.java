package com.musicMakers.Projeto.domain.dto;

// usuario só vem quando a pessoa já entrou
public record VerificacaoResponse(String email, StatusResponse usuario) {
}
