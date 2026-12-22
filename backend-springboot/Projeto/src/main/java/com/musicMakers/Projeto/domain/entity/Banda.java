package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
@Table(name = "banda")
public class Banda {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    
    @Column(name = "genero_musical")
    private String generoMusical;
    
    private String descricao;
    private String cidade;
    private String estado;
    private String contato;

    @Column(nullable = false)
    private boolean publica;

    // O fim do link da página: /b/endereco
    private String endereco;
    private String videos;
}
