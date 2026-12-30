package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Getter
@Setter
@Table(name = "negociacao")
public class Negociacao {

    // Perdida é "Não fechou": fica fora das colunas e pode voltar
    public enum Etapa {CONTATO, PROPOSTA, NEGOCIANDO, RESERVADA, FECHADO, PERDIDA}

    public enum Motivo {PRECO, DATA, SEM_RESPOSTA, OUTRO}

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banda_id", nullable = false)
    private Banda banda;

    // O show criado ao fechar
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "evento_id")
    private Evento evento;

    private String titulo;
    private String contratante;
    private String telefone;
    private LocalDate dia;
    private BigDecimal valor;

    @Column(name = "proximo_passo")
    private String proximoPasso;

    @Column(name = "proximo_em")
    private LocalDate proximoEm;

    private String anotacoes;

    @Enumerated(EnumType.STRING)
    private Etapa etapa;

    @Enumerated(EnumType.STRING)
    private Motivo motivo;

    @Column(name = "mudou_em", nullable = false)
    private Instant mudouEm = Instant.now();

    @Column(name = "fechou_em")
    private LocalDate fechouEm;

    @Column(name = "avisado_em")
    private LocalDate avisadoEm;
}
