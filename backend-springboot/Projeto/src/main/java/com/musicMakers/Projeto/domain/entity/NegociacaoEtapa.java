package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Entity
@Getter
@Setter
@Table(name = "negociacao_etapa")
public class NegociacaoEtapa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "negociacao_id", nullable = false)
    private Negociacao negociacao;

    // Vazia quando a conta foi excluída
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pessoa_id")
    private Usuario pessoa;

    @Enumerated(EnumType.STRING)
    private Negociacao.Etapa etapa;

    @Enumerated(EnumType.STRING)
    private Negociacao.Motivo motivo;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();
}
