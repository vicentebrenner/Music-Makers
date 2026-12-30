package com.musicMakers.Projeto.domain.entity;

import java.util.ArrayList;
import java.util.List;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

// Data e hora são as do relógio da banda (ver EventoService.FUSO).
@Entity
@Getter
@Setter
@Table(name = "evento")
public class Evento {

    public enum Tipo {ENSAIO, SHOW, OUTRO}

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banda_id", nullable = false)
    private Banda banda;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "criado_por")
    private Usuario criadoPor;

    @Enumerated(EnumType.STRING)
    private Tipo tipo;

    private String titulo;
    private LocalDateTime inicio;
    private LocalDateTime fim;
    private LocalTime chegada;
    private LocalTime passagem;
    private String local;
    private String descricao;

    @ManyToMany
    @JoinTable(name = "agenda_musica", joinColumns = @JoinColumn(name = "evento_id"), inverseJoinColumns = @JoinColumn(name = "musica_id"))
    @OrderColumn(name = "ordem_execucao")
    private List<Musica> setlist = new ArrayList<>();

    // Igual em todos os eventos criados pela mesma repetição.
    private UUID serie;

    // Aparece na página da banda
    @Column(nullable = false)
    private boolean publico;

    @Column(name = "lembrete_enviado", nullable = false)
    private boolean lembreteEnviado;

    @Column(name = "cobrado_em")
    private LocalDate cobradoEm;
}
