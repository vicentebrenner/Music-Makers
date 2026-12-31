package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.FeedbackRequest;
import com.musicMakers.Projeto.domain.dto.FeedbackResponse;
import com.musicMakers.Projeto.service.FeedbackService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/feedback")
@RequiredArgsConstructor
public class FeedbackController {

    private final FeedbackService feedbacks;

    @GetMapping
    public FeedbackResponse situacao() {
        return feedbacks.situacao();
    }

    @PostMapping
    public void enviar(@Valid @RequestBody FeedbackRequest dados) {
        feedbacks.enviar(dados);
    }

    @PutMapping("/depois")
    public void adiar() {
        feedbacks.adiar();
    }
}
