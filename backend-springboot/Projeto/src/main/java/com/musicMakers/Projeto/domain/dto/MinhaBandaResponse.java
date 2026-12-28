package com.musicMakers.Projeto.domain.dto;

import java.util.List;

public record MinhaBandaResponse(BandaResumo banda, boolean gestor, String funcao, List<String> modulos) {
}
