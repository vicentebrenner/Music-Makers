package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Getter
@Setter
@Table(name = "perfil_musico")
public class PerfilMusico {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", referencedColumnName = "id")
    private Usuario usuario;

    @Column(name = "instrumentos_principais", columnDefinition = "TEXT")
    private String instrumentosPrincipais;

    @Column(columnDefinition = "TEXT")
    private String biografia;

    private String estado;
    private String cidade;

    @Column(name = "link_videos", columnDefinition = "TEXT")
    private String linkVideos;

    @Column(name = "nivel_habilidade")
    private String nivelHabilidade;

    @Column(name = "generos_musicais")
    private String generosMusicais;

    private String whatsapp;
    private String cor;

    @Column(nullable = false)
    private boolean publico;

    @Column(name = "mostra_email", nullable = false)
    private boolean mostraEmail;

    @Column(name = "mostra_whatsapp", nullable = false)
    private boolean mostraWhatsapp;

    @Column(name = "avisa_vagas", nullable = false)
    private boolean avisaVagas;

    private boolean bloqueado;
}
