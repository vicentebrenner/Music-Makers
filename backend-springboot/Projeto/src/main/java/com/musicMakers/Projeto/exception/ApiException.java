package com.musicMakers.Projeto.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    private ApiException(HttpStatus status, String mensagem) {
        super(mensagem);
        this.status = status;
    }

    public static ApiException invalido(String mensagem) {
        return new ApiException(HttpStatus.BAD_REQUEST, mensagem);
    }

    public static ApiException naoAutenticado(String mensagem) {
        return new ApiException(HttpStatus.UNAUTHORIZED, mensagem);
    }

    public static ApiException acessoNegado(String mensagem) {
        return new ApiException(HttpStatus.FORBIDDEN, mensagem);
    }

    public static ApiException naoEncontrado(String mensagem) {
        return new ApiException(HttpStatus.NOT_FOUND, mensagem);
    }

    public static ApiException conflito(String mensagem) {
        return new ApiException(HttpStatus.CONFLICT, mensagem);
    }

    public static ApiException indisponivel(String mensagem) {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, mensagem);
    }

    public static ApiException muitosEmails() {
        return new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Muitos pedidos de e-mail hoje. Tente de novo amanhã.");
    }

    public static ApiException muitosConvites() {
        return new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Muitos convites hoje. Tente de novo amanhã ou mande o link da banda.");
    }

    public static ApiException contaTravada() {
        return new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Muitas senhas erradas nesta conta. Tente de novo em uma hora ou entre pelo Google.");
    }

    public static ApiException muitasTentativas() {
        return new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Aguarde um minuto e tente de novo.");
    }
}
