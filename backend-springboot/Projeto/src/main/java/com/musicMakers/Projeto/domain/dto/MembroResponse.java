package com.musicMakers.Projeto.domain.dto;

import java.util.Map;

public record MembroResponse(Long membroId, Long usuarioId, String nome, String email, String funcao, Map<String, Boolean> permissoes) {
}
