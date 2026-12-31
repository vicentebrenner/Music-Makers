package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.service.DadosPessoaisService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import java.util.List;
import java.util.Map;

import com.musicMakers.Projeto.domain.dto.AcessoRequest;
import com.musicMakers.Projeto.domain.dto.AlterarSenhaRequest;
import com.musicMakers.Projeto.domain.dto.CadastroRequest;
import com.musicMakers.Projeto.domain.dto.NovaSenhaRequest;
import com.musicMakers.Projeto.domain.dto.PreferenciasRequest;
import com.musicMakers.Projeto.domain.dto.RecuperarSenhaRequest;
import com.musicMakers.Projeto.domain.dto.StatusResponse;
import com.musicMakers.Projeto.domain.dto.VerificacaoRequest;
import com.musicMakers.Projeto.domain.dto.VerificacaoResponse;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.security.CookieSessao;
import com.musicMakers.Projeto.service.AcessoService;
import com.musicMakers.Projeto.service.ContaService;
import com.musicMakers.Projeto.service.SessaoService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/conta")
@RequiredArgsConstructor
public class ContaController {

    private final Entrada entrada;
    private final ContaService contaService;
    private final DadosPessoaisService dadosPessoais;
    private final SessaoService sessaoService;
    private final CookieSessao cookie;
    private final AcessoService acessoService;

    @PostMapping
    public void cadastrar(@Valid @RequestBody CadastroRequest dados, HttpServletRequest request) {
        contaService.cadastrar(dados, request.getRemoteAddr());
    }

    // Só entra direto no aparelho que criou a conta. Em outro, o link pode ter sido mandado por alguém que quer a pessoa na conta dele.
    @PostMapping("/verificacao")
    public VerificacaoResponse verificarEmail(@Valid @RequestBody VerificacaoRequest dados, HttpServletRequest request, HttpServletResponse response) {
        Usuario usuario = contaService.verificarEmail(dados.token());
        boolean mesmoAparelho = dados.email() != null && dados.email().trim().equalsIgnoreCase(usuario.getEmail());
        return new VerificacaoResponse(usuario.getEmail(), mesmoAparelho ? entrada.abrir(usuario, false, request, response) : null);
    }

    @PostMapping("/verificacao/reenviar")
    public void reenviarVerificacao(@Valid @RequestBody RecuperarSenhaRequest dados, HttpServletRequest request) {
        contaService.reenviarVerificacao(dados.email(), request.getRemoteAddr());
    }

    @PostMapping("/senha/esqueci")
    public void esqueciSenha(@Valid @RequestBody RecuperarSenhaRequest dados, HttpServletRequest request) {
        contaService.esqueciSenha(dados.email(), request.getRemoteAddr());
    }

    @PostMapping("/senha/redefinir")
    public StatusResponse redefinirSenha(@Valid @RequestBody NovaSenhaRequest dados, HttpServletRequest request, HttpServletResponse response) {
        return entrada.abrir(contaService.redefinirSenha(dados), false, request, response);
    }

    // Encerra todas as sessões e abre outra só para quem trocou.
    @PutMapping("/senha")
    public void trocarSenha(@Valid @RequestBody AlterarSenhaRequest dados, HttpServletResponse response) {
        cookie.gravar(response, sessaoService.abrir(contaService.trocarSenha(dados), false));
    }

    @GetMapping("/dados")
    public ResponseEntity<Map<String, List<Map<String, Object>>>> exportar() {
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"music-makers-meus-dados.json\"")
                .cacheControl(CacheControl.noStore()).body(dadosPessoais.exportar());
    }

    @PostMapping("/acesso")
    public void registrarAcesso(@RequestBody AcessoRequest dados) {
        acessoService.registrar(dados);
    }

    @PutMapping("/termos")
    public void aceitarTermos() {
        contaService.aceitarTermos();
    }

    @PutMapping("/preferencias")
    public void salvarPreferencias(@Valid @RequestBody PreferenciasRequest dados) {
        contaService.salvarPreferencias(dados);
    }
}
