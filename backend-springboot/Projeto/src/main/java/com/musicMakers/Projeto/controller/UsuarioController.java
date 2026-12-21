package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.AlterarSenhaRequest;
import com.musicMakers.Projeto.domain.dto.AlterarTipoRequest;
import com.musicMakers.Projeto.domain.dto.ExcluirContaRequest;
import com.musicMakers.Projeto.domain.dto.UsuarioResumo;
import com.musicMakers.Projeto.service.UsuarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService usuarioService;

    @GetMapping("/buscar")
    public List<UsuarioResumo> buscarMusicos(@RequestParam(required = false) String nome) {
        return usuarioService.buscarMusicos(nome);
    }

    @PutMapping("/{id}/senha")
    public void alterarSenha(@PathVariable Long id, @Valid @RequestBody AlterarSenhaRequest dados) {
        usuarioService.alterarSenha(id, dados);
    }

    @PutMapping("/{id}/tipo")
    public void alterarTipo(@PathVariable Long id, @Valid @RequestBody AlterarTipoRequest dados) {
        usuarioService.alterarTipo(id, dados.tipoUsuario());
    }

    @DeleteMapping("/{id}")
    public void excluir(@PathVariable Long id, @Valid @RequestBody ExcluirContaRequest dados) {
        usuarioService.excluir(id, dados.senha());
    }
}
