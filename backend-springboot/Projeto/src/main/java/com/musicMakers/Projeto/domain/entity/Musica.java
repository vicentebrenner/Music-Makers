package com.musicMakers.Projeto.domain.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
@Table(name = "musica")
public class Musica {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banda_id", nullable = false)
    private Banda banda;

    @Column(nullable = false)
    private String nome;

    private String origem; // Ex: autoral, cover, etc.

    private String tom;
    private Integer bpm;
    private Integer duracao; // em segundos
    private String link;
    private String capa; // código do Deezer
    private String letra; // com os acordes na linha de cima
    private String status; // NOVA, EM_ESTUDO, PRONTA
}
