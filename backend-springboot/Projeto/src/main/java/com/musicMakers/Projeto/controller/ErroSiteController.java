package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.ErroSiteRequest;
import com.musicMakers.Projeto.security.LimiteTentativas;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

// Erros do navegador passam pelo servidor: o site não fala direto com o registro de erros.
@Slf4j
@RestController
@RequiredArgsConstructor
public class ErroSiteController {

    private final LimiteTentativas limite;

    @PostMapping("/api/erros")
    public void registrar(@Valid @RequestBody ErroSiteRequest erro, HttpServletRequest request) {
        limite.verificar("erros-do-site", request.getRemoteAddr());
        limite.registrar("erros-do-site", request.getRemoteAddr());
        String pagina = erro.pagina() == null ? "" : erro.pagina().replaceFirst("[?#].*", "");
        log.error("Erro no site em {}: {}\n{}", pagina, erro.mensagem(), erro.pilha());
    }
}
