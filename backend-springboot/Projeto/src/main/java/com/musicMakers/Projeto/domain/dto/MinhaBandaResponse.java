package com.musicMakers.Projeto.domain.dto;

import java.util.List;

public record MinhaBandaResponse(BandaResumo banda, boolean gestor, boolean dono, String funcao, List<String> modulos) {
}
