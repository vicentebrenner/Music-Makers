package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.CompatibilidadeResponse;
import com.musicMakers.Projeto.domain.dto.CompatibilidadeResponse.Motivo;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Vaga;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

final class Compatibilidade {

    private record Criterio(Motivo motivo, int peso, String pedido, String oferecido) {
    }

    private Compatibilidade() {
    }

    // Só pesa o que a vaga preencheu: quem atende tudo o que foi pedido chega a 100%.
    static CompatibilidadeResponse comparar(Vaga vaga, PerfilMusico perfil) {
        List<Motivo> motivos = new ArrayList<>();
        int possivel = 0;
        int obtido = 0;
        for (Criterio c : List.of(
                new Criterio(Motivo.INSTRUMENTO, 40, vaga.getInstrumento(), perfil.getInstrumentosPrincipais()),
                new Criterio(Motivo.CIDADE, 20, vaga.getCidade(), perfil.getCidade()),
                new Criterio(Motivo.ESTADO, 15, vaga.getEstado(), perfil.getEstado()),
                new Criterio(Motivo.NIVEL, 15, vaga.getNivel(), perfil.getNivelHabilidade()),
                new Criterio(Motivo.ESTILO, 10, vaga.getBanda().getGeneroMusical(), perfil.getGenerosMusicais()))) {
            Set<String> pedido = partes(c.pedido());
            if (pedido.isEmpty()) continue;
            possivel += c.peso();
            if (Collections.disjoint(pedido, partes(c.oferecido()))) continue;
            obtido += c.peso();
            motivos.add(c.motivo());
        }
        return new CompatibilidadeResponse(Math.round(100f * obtido / possivel), motivos);
    }

    private static Set<String> partes(String texto) {
        return texto == null ? Set.of() : Stream.of(Campos.semAcento(texto).split("[,/;]| e ")).map(String::trim).filter(p -> !p.isEmpty())
                .collect(Collectors.toSet());
    }
}
