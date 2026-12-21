package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.ConviteBanda;
import java.time.LocalDateTime;

public record ConviteResponse(Long id, BandaResumo banda, UsuarioResumo usuarioConvidado, UsuarioResumo usuarioGestor,
                              String status, LocalDateTime dataEnvio, LocalDateTime dataResposta) {

    public static ConviteResponse de(ConviteBanda c) {
        return new ConviteResponse(c.getId(), BandaResumo.de(c.getBanda()), UsuarioResumo.de(c.getUsuarioConvidado()),
                UsuarioResumo.de(c.getUsuarioGestor()), c.getStatus(), c.getDataEnvio(), c.getDataResposta());
    }
}
