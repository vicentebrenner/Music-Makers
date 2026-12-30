package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Banda;
import com.musicMakers.Projeto.domain.entity.Vaga;

import java.time.LocalDate;
import java.util.List;

// O final só vem para quem tem a ver com a vaga: combina e candidatura para o músico, pendentes para o gestor.
public record VagaResponse(Long id, String titulo, String instrumento, String descricao, String nivel, String cidade, String estado, int quantidade,
                           LocalDate dataLimite, String pagamento, String ensaios, String status, boolean aberta, DaBanda banda, CompatibilidadeResponse combina,
                           MinhaCandidatura candidatura, Long pendentes, List<Candidato> candidatos) {

    // Só na lista de quem publicou: as fotos de quem espera resposta
    public record Candidato(String nome, String foto) {
    }

    public record DaBanda(Long id, String nome, String generoMusical, String endereco, String foto, String cor) {
    }

    public record MinhaCandidatura(Long id, String status) {
    }

    public static VagaResponse de(Vaga v, CompatibilidadeResponse combina, MinhaCandidatura candidatura, Long pendentes) {
        Banda b = v.getBanda();
        return new VagaResponse(v.getId(), v.getTitulo(), v.getInstrumento(), v.getDescricao(), v.getNivel(), v.getCidade(), v.getEstado(),
                v.getQuantidade(), v.getDataLimite(), v.getPagamento(), v.getEnsaios(), v.getStatus(), v.aceitaCandidaturas(),
                new DaBanda(b.getId(), b.getNome(), b.getGeneroMusical(), b.isPublica() ? b.getEndereco() : null, b.getFoto(), b.getCor()), combina, candidatura, pendentes, null);
    }

    public VagaResponse com(List<Candidato> candidatos) {
        return new VagaResponse(id, titulo, instrumento, descricao, nivel, cidade, estado, quantidade, dataLimite, pagamento, ensaios, status, aberta, banda, combina, candidatura,
                (long) candidatos.size(), candidatos.stream().limit(3).toList());
    }
}
