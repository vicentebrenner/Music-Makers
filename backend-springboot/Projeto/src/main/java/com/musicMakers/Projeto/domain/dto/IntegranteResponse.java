package com.musicMakers.Projeto.domain.dto;

import java.util.Map;

// As permissões de cada um só vão para o gestor.
public record IntegranteResponse(Long id, String nome, String foto, String funcao, boolean gestor, boolean eu, Map<String, Boolean> permissoes) {
}
