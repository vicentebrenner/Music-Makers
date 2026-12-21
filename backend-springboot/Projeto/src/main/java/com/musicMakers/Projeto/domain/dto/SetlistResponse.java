package com.musicMakers.Projeto.domain.dto;

import java.util.List;

// Todo membro vê a ordem do show. Os arquivos só vão para quem tem o módulo repertório.
public record SetlistResponse(boolean podeEditar, List<MusicaResponse> musicas) {
}
