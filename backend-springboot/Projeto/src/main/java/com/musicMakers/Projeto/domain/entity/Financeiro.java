package com.musicMakers.Projeto.domain.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Getter
@Setter
@Table(name = "financeiro")
public class Financeiro {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banda_id")
    private Banda banda;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "evento_id")
    private Evento evento;

    // Só na parte de cada um no cachê: quem recebe.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pessoa_id")
    private Usuario pessoa;

    private String tipo; // RECEITA, DESPESA
    private String descricao;
    private BigDecimal valor;
    
    @Column(name = "data_transacao")
    private LocalDate dataTransacao;

    private String categoria;

    private String status; // PAGO, PENDENTE

    // Um por formulário aberto: tentar de novo não lança outra vez
    @Column(updatable = false)
    private UUID pedido;
}
