package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Arquivo;

// "meu" separa o que é do instrumento de quem está vendo, ou de todos, do que é dos outros.
public record ArquivoResponse(Long id, Arquivo.Tipo tipo, String nome, long tamanho, String instrumento, boolean meu) {

    public static ArquivoResponse de(Arquivo a) {
        return de(a, true);
    }

    public static ArquivoResponse de(Arquivo a, boolean meu) {
        return new ArquivoResponse(a.getId(), a.getTipo(), a.getNome(), a.getTamanho(), a.getInstrumento(), meu);
    }
}
