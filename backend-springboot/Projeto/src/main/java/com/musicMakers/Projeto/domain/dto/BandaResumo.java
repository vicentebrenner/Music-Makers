package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Banda;

public record BandaResumo(Long id, String nome, String generoMusical, String descricao) {

    public static BandaResumo de(Banda b) {
        return new BandaResumo(b.getId(), b.getNome(), b.getGeneroMusical(), b.getDescricao());
    }
}
