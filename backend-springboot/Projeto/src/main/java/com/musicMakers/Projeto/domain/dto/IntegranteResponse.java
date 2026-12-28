package com.musicMakers.Projeto.domain.dto;

import java.time.LocalDate;
import java.util.Map;

// As permissões de cada um só vão para o gestor.
public record IntegranteResponse(Long id, Long usuarioId, String nome, String foto, String funcao, boolean gestor, boolean dono, LocalDate gestorAte, boolean eu, Map<String, Boolean> permissoes) {
}
