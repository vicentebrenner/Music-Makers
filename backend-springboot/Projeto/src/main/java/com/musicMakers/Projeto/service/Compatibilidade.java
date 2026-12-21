package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.PerfilCompativel;
import com.musicMakers.Projeto.domain.entity.Vaga;

import java.util.Map;

final class Compatibilidade {

    private static final Map<String, String> INSTRUMENTO_DA_FUNCAO = Map.of(
            "vocalista", "vocal", "guitarrista", "guitarra", "baixista", "baixo", "baterista", "bateria", "tecladista", "teclado");

    private Compatibilidade() {
    }

    static boolean tocaInstrumento(Vaga vaga, PerfilCompativel perfil) {
        String procurado = vaga.getInstrumentoNecessario().toLowerCase();
        String instrumentos = perfil.instrumentosPrincipais() == null ? "" : perfil.instrumentosPrincipais().toLowerCase();
        return instrumentos.contains(INSTRUMENTO_DA_FUNCAO.getOrDefault(procurado, procurado)) || igual(vaga.getFuncao(), perfil.funcao());
    }

    // Só pesa o que a vaga preencheu: quem atende tudo o que foi pedido chega a 100%.
    static int percentual(Vaga vaga, PerfilCompativel perfil) {
        int[][] criterios = {
                {40, 1, tocaInstrumento(vaga, perfil) ? 1 : 0},
                criterio(20, vaga.getCidade(), perfil.cidade()),
                criterio(15, vaga.getRegiao(), perfil.regiao()),
                criterio(10, vaga.getEstado(), perfil.estado()),
                criterio(10, vaga.getNivelExperiencia(), perfil.nivelHabilidade())};
        int possivel = 0;
        int obtido = 0;
        for (int[] c : criterios) {
            possivel += c[0] * c[1];
            obtido += c[0] * c[2];
        }
        return Math.round(100f * obtido / possivel);
    }

    private static int[] criterio(int peso, String pedido, String oferecido) {
        return new int[]{peso, pedido == null || pedido.isBlank() ? 0 : 1, igual(pedido, oferecido) ? 1 : 0};
    }

    private static boolean igual(String a, String b) {
        return a != null && !a.isBlank() && a.equalsIgnoreCase(b);
    }
}
