package com.musicMakers.Projeto.domain.dto;

import java.util.List;

// Diz quem está ocupado, nunca com o quê nem em qual banda.
public record ConflitoResponse(boolean mesmaBanda, List<String> ocupados) {
}
