package com.musicMakers.Projeto.domain.dto;

public record StatusResponse(Long id, String nome, String username, String email, String tipoUsuario,
                             Long membroId, Long bandaId, boolean gestor, long convitesPendentes, String idioma,
                             boolean pronto, boolean demonstracao, boolean aceitouTermos, boolean senhaPropria, String palcoEscondido, String emailsDesligados, String foto, boolean admin) {
}
