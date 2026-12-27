package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Historico;
import com.musicMakers.Projeto.domain.entity.Usuario;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public record HistoricoResponse(List<Registro> itens, boolean temMais, List<Pessoa> pessoas) {

    public record Pessoa(Long id, String nome, String foto) {
        public static Pessoa de(Usuario u) {
            return u == null ? null : new Pessoa(u.getId(), u.getNome(), u.getFoto());
        }
    }

    public record Registro(Long id, Historico.Tipo tipo, Pessoa pessoa, String alvo, String item, LocalDateTime quando,
                       List<Historico.Mudanca> mudancas, Instant criadoEm) {
        public static Registro de(Historico h) {
            return new Registro(h.getId(), h.getTipo(), Pessoa.de(h.getPessoa()), h.getAlvo() == null ? null : h.getAlvo().getNome(), h.getItem(),
                    h.getQuando(), h.getMudancas(), h.getCriadoEm());
        }
    }
}
