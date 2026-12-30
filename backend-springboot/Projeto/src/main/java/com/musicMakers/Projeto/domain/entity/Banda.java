package com.musicMakers.Projeto.domain.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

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

    @JsonIgnore
    private boolean bloqueada;

    // O fim do link da página: /b/endereco
    private String endereco;
    private String videos;
    private String foto;
    private String cor;

    @JsonIgnore
    @Column(name = "convite_token")
    private String conviteToken;

    @JsonIgnore
    @Column(name = "convite_expira")
    private LocalDateTime conviteExpira;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "convite_de")
    private Usuario conviteDe;

    // Banda de Teste: de qual admin ela é
    @JsonIgnore
    @Column(name = "teste_de", updatable = false)
    private Long testeDe;
}
