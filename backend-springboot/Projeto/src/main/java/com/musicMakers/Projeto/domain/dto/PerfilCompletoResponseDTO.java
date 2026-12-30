package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.PerfilMusico;

public record PerfilCompletoResponseDTO(String username, String instrumentosPrincipais, String nivelHabilidade, String generosMusicais, String cidade,
                                        String estado, String biografia, String linkVideos, String whatsapp, boolean publico, boolean mostraEmail,
                                        boolean mostraWhatsapp, boolean avisaVagas, String cor) {

    public static PerfilCompletoResponseDTO de(String username, PerfilMusico p) {
        return new PerfilCompletoResponseDTO(username, p.getInstrumentosPrincipais(), p.getNivelHabilidade(), p.getGenerosMusicais(), p.getCidade(),
                p.getEstado(), p.getBiografia(), p.getLinkVideos(), p.getWhatsapp(), p.isPublico(), p.isMostraEmail(), p.isMostraWhatsapp(), p.isAvisaVagas(), p.getCor());
    }
}
