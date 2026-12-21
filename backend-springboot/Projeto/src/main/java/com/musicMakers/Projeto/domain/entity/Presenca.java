package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
@Table(name = "presenca")
public class Presenca {

    public enum Resposta {VOU, TALVEZ, NAO_VOU}

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "evento_id", nullable = false)
    private Evento evento;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "membro_banda_id", nullable = false)
    private MembroBanda membro;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Resposta resposta;
}
