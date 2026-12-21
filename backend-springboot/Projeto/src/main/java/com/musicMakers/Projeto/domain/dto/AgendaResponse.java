package com.musicMakers.Projeto.domain.dto;

import java.util.List;

public record AgendaResponse(boolean podeEditar, List<EventoResponse> eventos) {
}
