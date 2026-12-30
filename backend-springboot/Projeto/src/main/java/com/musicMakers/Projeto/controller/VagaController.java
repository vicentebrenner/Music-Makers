package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.MusicoCompativelResponse;
import com.musicMakers.Projeto.domain.dto.VagaRequest;
import com.musicMakers.Projeto.domain.dto.VagaResponse;
import com.musicMakers.Projeto.domain.dto.VagasResponse;
import com.musicMakers.Projeto.service.VagaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/vagas")
@RequiredArgsConstructor
public class VagaController {

    private final VagaService vagaService;

    @GetMapping
    public VagasResponse procurar(@RequestParam(required = false) String instrumento, @RequestParam(required = false) String nivel,
                                  @RequestParam(required = false) String cidade, @RequestParam(required = false) String estilo,
                                  @RequestParam(required = false) String estado, @RequestParam(required = false) String pagamento,
                                  @RequestParam(defaultValue = "0") int pagina) {
        return vagaService.procurar(instrumento, nivel, cidade, estado, estilo, pagamento, pagina);
    }

    @GetMapping("/banda/{bandaId}")
    public List<VagaResponse> listarPorBanda(@PathVariable Long bandaId) {
        return vagaService.listarPorBanda(bandaId);
    }

    @GetMapping("/{id}/compativeis")
    public List<MusicoCompativelResponse> buscarCompativeis(@PathVariable Long id) {
        return vagaService.buscarCompativeis(id);
    }

    @PostMapping("/banda/{bandaId}")
    public VagaResponse criar(@PathVariable Long bandaId, @Valid @RequestBody VagaRequest dados) {
        return vagaService.criar(bandaId, dados);
    }

    @PutMapping("/{id}")
    public void atualizar(@PathVariable Long id, @Valid @RequestBody VagaRequest dados) {
        vagaService.atualizar(id, dados);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        vagaService.excluir(id);
    }
}
