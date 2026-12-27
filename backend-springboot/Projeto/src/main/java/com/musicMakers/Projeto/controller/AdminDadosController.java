package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.CookieAdmin;
import com.musicMakers.Projeto.service.AdminDadosService;
import com.musicMakers.Projeto.service.AdminService;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Hidden
@RestController
@RequestMapping("/${admin.caminho}/api")
@ConditionalOnExpression(AdminController.LIGADA)
@RequiredArgsConstructor
public class AdminDadosController {

    private final AdminService admin;
    private final AdminDadosService dados;
    private final CookieAdmin cookie;

    // Roda antes de cada pedido desta classe: aqui nada responde sem sessão de admin.
    @ModelAttribute
    void exigirAdmin(HttpServletRequest request) {
        if (cookie.ler(request).flatMap(admin::ler).isEmpty()) throw ApiException.naoAutenticado("Sua sessão expirou. Faça login novamente.");
    }

    @GetMapping("/resumo")
    public AdminDadosService.Resumo resumo() {
        return dados.resumo();
    }

    @GetMapping("/usuarios")
    public AdminDadosService.Pagina<AdminDadosService.Conta> usuarios(@RequestParam(defaultValue = "") String busca, @RequestParam(defaultValue = "0") int pagina) {
        return dados.usuarios(busca, pagina);
    }

    @GetMapping("/bandas")
    public AdminDadosService.Pagina<AdminDadosService.Banda> bandas(@RequestParam(defaultValue = "") String busca, @RequestParam(defaultValue = "0") int pagina) {
        return dados.bandas(busca, pagina);
    }

    @GetMapping("/uso")
    public AdminDadosService.Uso uso() {
        return dados.uso();
    }

    @GetMapping("/registros")
    public List<AdminService.Registro> registros() {
        return admin.registros();
    }
}
