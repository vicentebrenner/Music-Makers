package com.musicMakers.Projeto.domain.dto;

import java.util.List;

public record VagasResponse(List<VagaResponse> vagas, boolean temMais, int total) {
}
