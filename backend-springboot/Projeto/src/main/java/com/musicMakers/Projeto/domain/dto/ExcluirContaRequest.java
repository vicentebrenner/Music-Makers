package com.musicMakers.Projeto.domain.dto;

import java.util.List;

// bandas: as que a pessoa viu na tela que saem junto com a conta
public record ExcluirContaRequest(String senha, String credential, List<Long> bandas) {
}
