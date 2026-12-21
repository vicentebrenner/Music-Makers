package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Arquivo;

public record ArquivoResponse(Long id, Arquivo.Tipo tipo, String nome, long tamanho) {

    public static ArquivoResponse de(Arquivo a) {
        return new ArquivoResponse(a.getId(), a.getTipo(), a.getNome(), a.getTamanho());
    }
}
