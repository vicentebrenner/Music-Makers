package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Getter
@Setter
@Table(name = "vaga")
public class Vaga {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banda_id")
    private Banda banda;

    private String titulo;

    @Column(name = "instrumento_necessario")
    private String instrumento;

    private String descricao;
    private String status; // ABERTA, PAUSADA, PREENCHIDA

    @Column(name = "quantidade_vagas")
    private Integer quantidade = 1;

    @Column(name = "nivel_experiencia")
    private String nivel;

    @Column(name = "data_limite")
    private LocalDate dataLimite;

    private String pagamento; // CACHE, COMBINAR, SEM_CACHE
    private String ensaios;
    private String cidade;
    private String estado;
    private boolean bloqueada;

    public boolean aceitaCandidaturas() {
        return "ABERTA".equals(status) && (dataLimite == null || !dataLimite.isBefore(LocalDate.now()));
    }
}
