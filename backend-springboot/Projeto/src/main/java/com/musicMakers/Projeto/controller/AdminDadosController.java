package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.CookieAdmin;
import com.musicMakers.Projeto.domain.dto.ComunicadoRequest;
import com.musicMakers.Projeto.service.AdminControleService;
import com.musicMakers.Projeto.service.AdminControleService.Publico;
import com.musicMakers.Projeto.service.AdminDadosService;
import com.musicMakers.Projeto.service.AdminService;
import com.musicMakers.Projeto.service.DenunciaService;
import com.musicMakers.Projeto.service.FeedbackService;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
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

    public record Alcance(int pessoas) {
    }

    private final AdminService admin;
    private final AdminDadosService dados;
    private final AdminControleService controle;
    private final DenunciaService denuncias;
    private final FeedbackService feedbacks;
    private final CookieAdmin cookie;

    // Roda antes de cada pedido desta classe: aqui nada responde sem sessão de admin.
    @ModelAttribute
    void exigirAdmin(HttpServletRequest request) {
        request.setAttribute("admin", cookie.ler(request).flatMap(admin::ler)
                .orElseThrow(() -> ApiException.naoAutenticado("Sua sessão expirou. Faça login novamente.")));
    }

    @GetMapping("/resumo")
    public AdminDadosService.Resumo resumo() {
        return dados.resumo();
    }

    @GetMapping("/usuarios")
    public AdminDadosService.Pagina<AdminDadosService.Conta> usuarios(@RequestParam(defaultValue = "") String busca, @RequestParam(defaultValue = "0") int pagina,
                                                                       @RequestParam(defaultValue = "TODAS") AdminDadosService.FiltroConta mostrar,
                                                                       @RequestParam(defaultValue = "ACESSO") AdminDadosService.OrdemConta ordem) {
        return dados.usuarios(busca, mostrar, ordem, pagina);
    }

    @PostMapping("/usuarios/planilha")
    public List<AdminDadosService.Conta> exportar(@RequestAttribute("admin") String quem) {
        return controle.exportar(quem);
    }

    @GetMapping("/bandas")
    public AdminDadosService.Pagina<AdminDadosService.Banda> bandas(@RequestParam(defaultValue = "") String busca, @RequestParam(defaultValue = "0") int pagina,
                                                                     @RequestParam(defaultValue = "TODAS") AdminDadosService.FiltroBanda mostrar,
                                                                     @RequestParam(defaultValue = "MUDANCA") AdminDadosService.OrdemBanda ordem) {
        return dados.bandas(busca, mostrar, ordem, pagina);
    }

    @GetMapping("/uso")
    public AdminDadosService.Uso uso() {
        return dados.uso();
    }

    @GetMapping("/publicos")
    public AdminDadosService.Pagina<AdminDadosService.PaginaPublica> publicos(@RequestParam(defaultValue = "") String busca, @RequestParam(defaultValue = "0") int pagina,
                                                                               @RequestParam(defaultValue = "TODOS") AdminDadosService.FiltroPublico mostrar) {
        return dados.publicos(busca, mostrar, pagina);
    }

    @PutMapping("/usuarios/{id}/suspensao")
    public void suspender(@RequestAttribute("admin") String quem, @PathVariable Long id) {
        controle.suspender(quem, id, true);
    }

    @DeleteMapping("/usuarios/{id}/suspensao")
    public void reativar(@RequestAttribute("admin") String quem, @PathVariable Long id) {
        controle.suspender(quem, id, false);
    }

    @DeleteMapping("/usuarios/{id}/sessoes")
    public void encerrarSessoes(@RequestAttribute("admin") String quem, @PathVariable Long id) {
        controle.encerrarSessoes(quem, id);
    }

    @PostMapping("/usuarios/{id}/confirmacao")
    public void reenviarConfirmacao(@RequestAttribute("admin") String quem, @PathVariable Long id) {
        controle.reenviarConfirmacao(quem, id);
    }

    @PutMapping("/publicos/{tipo}/{id}/bloqueio")
    public void tirarDoAr(@RequestAttribute("admin") String quem, @PathVariable Publico tipo, @PathVariable Long id) {
        controle.bloquear(quem, tipo, id, true);
    }

    @DeleteMapping("/publicos/{tipo}/{id}/bloqueio")
    public void liberar(@RequestAttribute("admin") String quem, @PathVariable Publico tipo, @PathVariable Long id) {
        controle.bloquear(quem, tipo, id, false);
    }

    @GetMapping("/saude")
    public AdminDadosService.Saude saude() {
        return dados.saude();
    }

    @GetMapping("/denuncias")
    public List<DenunciaService.Denuncia> denuncias() {
        return denuncias.abertas();
    }

    @GetMapping("/denuncias/total")
    public int totalDeDenuncias() {
        return denuncias.total();
    }

    @DeleteMapping("/denuncias/{id}")
    public void arquivarDenuncia(@RequestAttribute("admin") String quem, @PathVariable Long id) {
        controle.arquivarDenuncia(quem, id);
    }

    @GetMapping("/feedbacks")
    public FeedbackService.Recebidos feedbacks() {
        return feedbacks.recebidos();
    }

    @GetMapping("/avisos")
    public Alcance alcance() {
        return new Alcance(controle.alcance());
    }

    @PostMapping("/avisos")
    public Alcance avisar(@RequestAttribute("admin") String quem, @Valid @RequestBody ComunicadoRequest aviso) {
        return new Alcance(controle.avisarTodos(quem, aviso.texto(), aviso.textoIngles()));
    }

    @GetMapping("/registros")
    public List<AdminService.Registro> registros() {
        return admin.registros();
    }
}
