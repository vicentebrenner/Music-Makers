package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.CompatibilidadeResponse;
import com.musicMakers.Projeto.domain.dto.CompatibilidadeResponse.Motivo;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Vaga;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;

final class Compatibilidade {

    private record Criterio(Motivo motivo, int peso, String pedido, String oferecido) {
    }

    private Compatibilidade() {
    }

    // Os pesos também estão na página inicial (web/src/inicio/Mapa.tsx): mudar os dois juntos.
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
            Set<String> pedido = Campos.partes(c.pedido());
            if (pedido.isEmpty()) continue;
            possivel += c.peso();
            if (Collections.disjoint(pedido, Campos.partes(c.oferecido()))) continue;
            obtido += c.peso();
            motivos.add(c.motivo());
        }
        return new CompatibilidadeResponse(Math.round(100f * obtido / possivel), motivos);
    }
}
