package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Aviso;
import com.musicMakers.Projeto.domain.entity.Presenca;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public record AvisosResponse(long naoLidos, List<AvisoItem> avisos) {

    public record AvisoItem(Long id, Aviso.Tipo tipo, Long bandaId, String banda, Long pessoaId, String pessoa, String foto, Long alvoId, String assunto, LocalDateTime quando,
                       Presenca.Resposta resposta, boolean lido, Instant criadoEm) {
        public static AvisoItem de(Aviso a) {
            return new AvisoItem(a.getId(), a.getTipo(), a.getBanda() == null ? null : a.getBanda().getId(), a.getBanda() == null ? null : a.getBanda().getNome(), 
                    a.getPessoa() == null ? null : a.getPessoa().getId(), a.getPessoa() == null ? null : a.getPessoa().getNome(), a.getPessoa() == null ? null : a.getPessoa().getFoto(),
                    a.getAlvoId(), a.getAssunto(), a.getQuando(), a.getResposta(), a.isLido(), a.getCriadoEm());
        }
    }
}
