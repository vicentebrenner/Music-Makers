package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Table(name = "arquivo")
public class Arquivo {

    public enum Tipo {CIFRA, LETRA, PARTITURA, TABLATURA, AUDIO, COMPROVANTE}

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banda_id")
    private Banda banda;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "musica_id")
    private Musica musica;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "financeiro_id")
    private Financeiro lancamento;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Tipo tipo;

    private String nome;
    private String instrumento;
    private String chave;
    private String formato;
    private long tamanho;
    private boolean pronto;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm;
}
