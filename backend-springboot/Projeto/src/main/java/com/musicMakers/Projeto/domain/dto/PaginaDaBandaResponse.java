package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Banda;

// O que a tela Banda edita e a lista de bandas não traz
public record PaginaDaBandaResponse(String nome, boolean publica, String endereco, String descricao, String videos) {

    public static PaginaDaBandaResponse de(Banda b) {
        return new PaginaDaBandaResponse(b.getNome(), b.isPublica(), b.getEndereco(), b.getDescricao(), b.getVideos());
    }
}
