package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Getter
@Setter
@Table(name = "perfil_gestor")
public class PerfilGestor {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", referencedColumnName = "id")
    private Usuario usuario;

    private String whatsapp;
    private String estado;
    private String cidade;

    @Column(name = "nome_produtora")
    private String nomeProdutora;

    @Column(name = "tempo_experiencia_gestao")
    private String tempoExperienciaGestao;

    @Column(name = "generos_musicais")
    private String generosMusicais;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(name = "links_profissionais", columnDefinition = "TEXT")
    private String linksProfissionais;
}
