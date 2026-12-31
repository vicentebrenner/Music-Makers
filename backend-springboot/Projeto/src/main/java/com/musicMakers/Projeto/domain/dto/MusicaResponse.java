package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Musica;

import java.util.List;

public record MusicaResponse(Long id, String nome, String origem, String status, String tom, Integer bpm, Integer duracao,
                             String link, String capa, String letra, Integer versao, List<ArquivoResponse> arquivos) {

    public static MusicaResponse de(Musica m, List<ArquivoResponse> arquivos) {
        return new MusicaResponse(m.getId(), m.getNome(), m.getOrigem(), m.getStatus(), m.getTom(), m.getBpm(),
                m.getDuracao(), m.getLink(), m.getCapa(), m.getLetra(), versao(m), arquivos);
    }

    public static int versao(Musica m) {
        return Versao.de(m.getNome(), m.getOrigem(), m.getStatus(), m.getTom(), m.getBpm(), m.getDuracao(), m.getLink(), m.getCapa(), m.getLetra());
    }
}
