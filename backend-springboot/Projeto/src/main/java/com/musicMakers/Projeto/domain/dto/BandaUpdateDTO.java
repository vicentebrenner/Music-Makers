package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record BandaUpdateDTO(
        @Pattern(regexp = "(?s).*\\S.*", message = "Informe um nome de até 255 caracteres.") @Size(max = 255, message = "Informe um nome de até 255 caracteres.") String nome,
        @Size(max = 100, message = "Gênero muito longo.") String generoMusical,
        @Size(max = 3000, message = "Descrição muito longa.") String descricao,
        @Size(max = 150, message = "Cidade muito longa.") String cidade,
        @Size(max = 100, message = "Estado muito longo.") String estado,
        @Size(max = 255, message = "Contato muito longo.") String contato,
        Boolean publica,
        String endereco,
        String videos,
        @Pattern(regexp = CORES, message = "Valor inválido.") String cor) {

    // Vazio volta para a cor do tema. As cores ficam em web/src/index.css
    static final String CORES = "|VERMELHO|LARANJA|VERDE|CIANO|AZUL|MARINHO|ROXO|ROSA|MARROM|GRAFITE";

}
