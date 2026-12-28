package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;

// Só leitura: quem grava é o BloqueioService, em SQL.
@Entity
@Getter
@Table(name = "bloqueio")
public class Bloqueio {

    @Id
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    // Uma das duas: a pessoa ou a banda bloqueada
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pessoa_id")
    private Usuario pessoa;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banda_id")
    private Banda banda;
}
