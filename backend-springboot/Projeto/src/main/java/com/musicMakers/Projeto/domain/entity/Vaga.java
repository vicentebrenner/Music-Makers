package com.musicMakers.Projeto.domain.entity;

import java.time.LocalDate;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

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
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Banda banda;

    private String titulo;
    
    @Column(name = "instrumento_necessario")
    private String instrumentoNecessario;
    
    private String descricao;
    private String status; // ABERTA, EM_ANDAMENTO, ENCERRADA
    
    @Column(name = "quantidade_vagas")
    private Integer quantidadeVagas = 1;
    
    @Column(columnDefinition = "TEXT")
    private String responsabilidades;
    
    @Column(name = "requisitos_obrigatorios", columnDefinition = "TEXT")
    private String requisitosObrigatorios;
    
    @Column(name = "requisitos_desejaveis", columnDefinition = "TEXT")
    private String requisitosDesejaveis;
    
    @Column(name = "nivel_experiencia")
    private String nivelExperiencia;
    
    @Column(name = "data_limite")
    private LocalDate dataLimite;
    
    private String pais;
    private String estado;
    private String regiao;
    private String cidade;
    private String bairro;
    private String funcao;

    public boolean aceitaCandidaturas() {
        return "ABERTA".equals(status) && (dataLimite == null || !dataLimite.isBefore(LocalDate.now()));
    }

    public String getBandaNome() {
        return banda != null ? banda.getNome() : null;
    }

    public Long getBandaId() {
        return banda != null ? banda.getId() : null;
    }
}
