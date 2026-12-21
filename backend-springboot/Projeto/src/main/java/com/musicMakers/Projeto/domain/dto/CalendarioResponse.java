package com.musicMakers.Projeto.domain.dto;

// O endereço só aparece ao ser criado: o banco guarda apenas o hash.
public record CalendarioResponse(boolean ativo, String endereco) {
}
