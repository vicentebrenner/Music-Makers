package com.musicMakers.Projeto.domain.dto;

public record PerfilCompativel(Long id, Long usuarioId, String nome, String instrumentosPrincipais, String funcao, String cidade,
                               String regiao, String estado, String nivelHabilidade, String disponibilidade) {
}
