package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.service.FotoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.io.InputStream;
import java.time.Duration;

@RestController
@RequiredArgsConstructor
public class FotoController {

    private final FotoService fotoService;

    @PutMapping("/api/fotos/minha")
    public void trocarMinha(InputStream foto) throws IOException {
        fotoService.trocarMinha(foto);
    }

    @DeleteMapping("/api/fotos/minha")
    public void tirarMinha() {
        fotoService.tirarMinha();
    }

    @PutMapping("/api/fotos/banda/{id}")
    public void trocarDaBanda(@PathVariable Long id, InputStream foto) throws IOException {
        fotoService.trocarDaBanda(id, foto);
    }

    @DeleteMapping("/api/fotos/banda/{id}")
    public void tirarDaBanda(@PathVariable Long id) {
        fotoService.tirarDaBanda(id);
    }

    // Só o navegador guarda: em um cache no caminho, a foto apagada continuaria no ar.
    @GetMapping("/api/publico/fotos/{chave}.jpg")
    public ResponseEntity<byte[]> abrir(@PathVariable String chave) {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePrivate())
                .body(fotoService.abrir(chave));
    }
}
