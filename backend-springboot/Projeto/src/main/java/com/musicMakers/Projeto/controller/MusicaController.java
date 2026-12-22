package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.MusicaAchadaResponse;
import com.musicMakers.Projeto.domain.dto.MusicaRequest;
import com.musicMakers.Projeto.domain.dto.MusicaUpdateDTO;
import com.musicMakers.Projeto.domain.dto.MusicaResponse;
import com.musicMakers.Projeto.service.MusicaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/musicas")
@RequiredArgsConstructor
public class MusicaController {

    private final MusicaService musicaService;

    @GetMapping("/banda/{bandaId}")
    public List<MusicaResponse> listar(@PathVariable Long bandaId) {
        return musicaService.listar(bandaId);
    }

    @GetMapping("/busca")
    public List<MusicaAchadaResponse> procurar(@RequestParam String nome) {
        return musicaService.procurar(nome);
    }

    @GetMapping("/busca/{id}/andamento")
    public int andamento(@PathVariable long id) {
        return musicaService.andamento(id);
    }

    @PostMapping("/banda/{bandaId}")
    public MusicaResponse adicionar(@PathVariable Long bandaId, @Valid @RequestBody MusicaRequest dados) {
        return musicaService.adicionar(bandaId, dados);
    }

    @PutMapping("/{id}")
    public MusicaResponse atualizar(@PathVariable Long id, @Valid @RequestBody MusicaUpdateDTO dados) {
        return musicaService.atualizar(id, dados);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        musicaService.excluir(id);
    }
}
