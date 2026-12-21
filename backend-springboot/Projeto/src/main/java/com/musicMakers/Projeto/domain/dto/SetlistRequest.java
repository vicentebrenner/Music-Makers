package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record SetlistRequest(@NotNull(message = "Informe as músicas.") @Size(max = 100, message = "O setlist pode ter até 100 músicas.") List<Long> musicas) {
}
