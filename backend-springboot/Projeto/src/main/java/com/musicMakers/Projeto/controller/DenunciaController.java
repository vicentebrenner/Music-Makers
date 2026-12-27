package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.DenunciaRequest;
import com.musicMakers.Projeto.security.LimiteTentativas;
import com.musicMakers.Projeto.service.DenunciaService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

// Quem não tem conta também vê as páginas, então também pode denunciar.
@RestController
@RequiredArgsConstructor
public class DenunciaController {

    private final DenunciaService denuncias;
    private final LimiteTentativas limite;

    @PostMapping("/api/denuncias")
    public void denunciar(@Valid @RequestBody DenunciaRequest dados, HttpServletRequest request) {
        limite.verificar("denuncia", request.getRemoteAddr());
        limite.registrar("denuncia", request.getRemoteAddr());
        denuncias.criar(dados);
    }
}
