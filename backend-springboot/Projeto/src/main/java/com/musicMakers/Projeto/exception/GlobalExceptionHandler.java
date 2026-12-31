package com.musicMakers.Projeto.exception;

import com.musicMakers.Projeto.domain.dto.ErroResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.catalina.connector.ClientAbortException;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
@RequiredArgsConstructor
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final String INVALIDA = "Requisição inválida. Confira os dados enviados.";

    private final Tradutor tradutor;

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Object> tratar(ApiException e) {
        return responder(e.getStatus(), e.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Object> tratar(DataIntegrityViolationException e) {
        log.warn("Dados recusados pelo banco: {}", e.getCause() instanceof ConstraintViolationException c ? c.getConstraintName() : e.getClass().getSimpleName());
        // O Postgres não guarda o caractere nulo
        if (e.getMostSpecificCause() instanceof SQLException s && "22021".equals(s.getSQLState())) return responder(HttpStatus.BAD_REQUEST, INVALIDA);
        return responder(HttpStatus.CONFLICT, "Não foi possível salvar: algum dado já existe ou passa do tamanho permitido.");
    }

    // A pessoa saiu da página antes da resposta: não é erro e não há para quem responder
    @ExceptionHandler(ClientAbortException.class)
    public void ignorar(ClientAbortException e) {
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Object> tratar(Exception e) {
        log.error("Erro inesperado", e);
        return responder(HttpStatus.INTERNAL_SERVER_ERROR, "Ocorreu uma falha no servidor. Tente novamente.");
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException e, HttpHeaders headers,
                                                                  HttpStatusCode status, WebRequest request) {
        return responder(status, e.getFieldErrors().stream().map(FieldError::getDefaultMessage).distinct()
                .map(this::traduzir).collect(Collectors.joining(" ")));
    }

    // Página que não existe: o site abre e mostra o erro, e o Google vê que não é para guardar
    @Override
    protected ResponseEntity<Object> handleNoResourceFoundException(NoResourceFoundException e, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        String caminho = e.getResourcePath();
        // Um arquivo que falta responde curto, a não ser que alguém tenha aberto o endereço no navegador
        boolean arquivo = caminho.contains(".") && !String.valueOf(request.getHeader(HttpHeaders.ACCEPT)).contains(MediaType.TEXT_HTML_VALUE);
        if (caminho.startsWith("api/") || arquivo) return super.handleNoResourceFoundException(e, headers, status, request);
        return ResponseEntity.status(status).contentType(new MediaType(MediaType.TEXT_HTML, StandardCharsets.UTF_8)).cacheControl(CacheControl.noCache())
                .body(new ClassPathResource("static/index.html"));
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception e, Object body, HttpHeaders headers,
                                                             HttpStatusCode status, WebRequest request) {
        return responder(status, status.value() == 404 ? "Endereço não encontrado." : INVALIDA);
    }

    private ResponseEntity<Object> responder(HttpStatusCode status, String mensagem) {
        return ResponseEntity.status(status).body(new ErroResponse(status.value(), traduzir(mensagem)));
    }

    private String traduzir(String mensagem) {
        return tradutor.traduzir(mensagem, LocaleContextHolder.getLocale());
    }
}
