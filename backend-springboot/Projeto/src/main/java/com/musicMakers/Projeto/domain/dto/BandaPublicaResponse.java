package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Banda;

import java.time.LocalDateTime;
import java.util.List;

public record BandaPublicaResponse(String nome, String foto, String cor, String endereco, boolean publica, String generoMusical, String descricao, String cidade, String estado,
                                   String contato, List<String> videos, List<Integrante> integrantes, List<Show> shows, List<VagaAberta> vagas) {

    // Quem não ligou a própria página aparece só com o primeiro nome.
    public record Integrante(String nome, String foto, String funcao, String username) {
    }

    public record Show(String titulo, LocalDateTime inicio, String local) {
    }

    public record VagaAberta(Long id, String titulo) {
    }

    public static BandaPublicaResponse de(Banda b, List<Integrante> integrantes, List<Show> shows, List<VagaAberta> vagas) {
        return new BandaPublicaResponse(b.getNome(), b.getFoto(), b.getCor(), b.getEndereco(), b.isPublica(), b.getGeneroMusical(), b.getDescricao(), b.getCidade(), b.getEstado(),
                b.getContato(), PerfilPublicoResponse.itens(b.getVideos(), "\n"), integrantes, shows, vagas);
    }
}
