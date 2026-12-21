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
    
    private String localizacao;
    
    private String pais;
    private String estado;
    private String regiao;
    private String cidade;
    private String bairro;
    private String funcao;
    
    @Column(name = "ministerios_interesse", columnDefinition = "TEXT")
    private String ministeriosInteresse;
    
    @Column(name = "formacao_musical", columnDefinition = "TEXT")
    private String formacaoMusical;
    
    @Column(name = "link_videos", columnDefinition = "TEXT")
    private String linkVideos;

    @Column(name = "nivel_habilidade")
    private String nivelHabilidade;

    @Column(name = "tempo_experiencia")
    private String tempoExperiencia;

    @Column(name = "generos_musicais")
    private String generosMusicais;

    @Column(columnDefinition = "TEXT")
    private String influencias;

    @Column(name = "status_busca")
    private String statusBusca;

    private String disponibilidade;

    private String equipamento;

    @Column(name = "redes_sociais")
    private String redesSociais;

    private String whatsapp;

    @Column(nullable = false)
    private boolean publico;

    @Column(name = "mostra_email", nullable = false)
    private boolean mostraEmail;

    @Column(name = "mostra_whatsapp", nullable = false)
    private boolean mostraWhatsapp;

    @Column(name = "data_nascimento")
    private String dataNascimento;
}
