package com.musicMakers.Projeto.domain.dto;

public record ErroSiteRequest(String mensagem, String pilha, String pagina) {

    // Um erro comprido chega cortado, em vez de se perder
    public ErroSiteRequest {
        mensagem = corta(mensagem, 500);
        pilha = corta(pilha, 4000);
        pagina = corta(pagina, 200);
    }

    private static String corta(String texto, int limite) {
        return texto == null || texto.length() <= limite ? texto : texto.substring(0, limite);
    }
}
