package com.musicMakers.Projeto.domain.dto;

import java.util.List;

// Todo membro vê a ordem do show, as letras e os arquivos. Mudar é só para quem tem o módulo repertório.
public record SetlistResponse(boolean podeEditar, List<MusicaResponse> musicas) {
}
