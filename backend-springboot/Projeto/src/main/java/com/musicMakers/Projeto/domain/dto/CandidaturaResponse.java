package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Candidatura;

import java.time.LocalDate;

// O músico recebe a vaga; o gestor recebe quem se candidatou.
public record CandidaturaResponse(Long id, String status, String mensagem, LocalDate data, VagaResponse vaga, PerfilPublicoResponse perfil,
                                  CompatibilidadeResponse combina, Long usuarioId) {

    public static CandidaturaResponse de(Candidatura c, VagaResponse vaga, PerfilPublicoResponse perfil, CompatibilidadeResponse combina) {
        return new CandidaturaResponse(c.getId(), c.getStatus(), c.getMensagem(), c.getDataCandidatura().toLocalDate(), vaga, perfil, combina,
                perfil == null ? null : c.getPerfilMusico().getUsuario().getId());
    }
}
