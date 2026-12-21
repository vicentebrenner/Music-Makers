package com.musicMakers.Projeto.domain.dto;

import java.util.List;

public record CompatibilidadeResponse(int percentual, List<Motivo> motivos) {

    public enum Motivo {INSTRUMENTO, CIDADE, ESTADO, NIVEL, ESTILO}
}
