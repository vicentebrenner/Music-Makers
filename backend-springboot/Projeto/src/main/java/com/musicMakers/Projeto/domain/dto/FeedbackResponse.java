package com.musicMakers.Projeto.domain.dto;

// convida: hora de perguntar na tela Início. restam: quantos ainda cabem nas últimas 24 horas
public record FeedbackResponse(boolean convida, int restam) {
}
