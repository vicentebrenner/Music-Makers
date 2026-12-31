package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Evento;
import com.musicMakers.Projeto.domain.entity.Presenca.Resposta;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

// As respostas de cada pessoa só vão para quem cuida da agenda.
public record EventoResponse(Long id, Long bandaId, Evento.Tipo tipo, String titulo, LocalDateTime inicio, LocalDateTime fim, String local, String descricao,
                             boolean repete, boolean publico, Resposta minhaResposta, long confirmados, long musicas, List<Pessoa> pessoas, boolean cobradoHoje,
                             LocalTime chegada, LocalTime passagem, int versao) {

    public static int versao(Evento e) {
        return Versao.de(e.getTipo(), e.getTitulo(), e.getInicio(), e.getFim(), e.getChegada(), e.getPassagem(), e.getLocal(), e.getDescricao(), e.isPublico());
    }

    public record Pessoa(String nome, String foto, Resposta resposta) {
    }
}
