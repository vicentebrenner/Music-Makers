package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.AcessoRequest;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class AcessoService {

    private final JdbcTemplate banco;
    private final AutorizacaoService autorizacao;

    public void registrar(AcessoRequest acesso) {
        banco.update("INSERT INTO acesso (usuario_id, dia, celular, instalado) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
                autorizacao.usuarioAtual().getId(), hoje(), acesso.celular(), acesso.instalado());
    }

    public void registrarDemonstracao() {
        banco.update("INSERT INTO demonstracao_dia AS d (dia, entradas) VALUES (?, 1) ON CONFLICT (dia) DO UPDATE SET entradas = d.entradas + 1", hoje());
    }

    @Scheduled(fixedDelayString = "P1D", initialDelayString = "PT5M")
    public void limpar() {
        LocalDate limite = hoje().minusMonths(12);
        banco.update("DELETE FROM acesso WHERE dia < ?", limite);
        banco.update("DELETE FROM demonstracao_dia WHERE dia < ?", limite);
        banco.update("DELETE FROM email_dia WHERE dia < ?", limite);
    }

    static LocalDate hoje() {
        return EventoService.agora().toLocalDate();
    }
}
