package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.Instant;
import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

@Entity
@Getter
@Setter
@Table(name = "usuario")
public class Usuario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    private String email;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String senha;

    // Falso para quem criou a conta pelo Google e nunca escolheu uma senha
    @JsonIgnore
    @Column(name = "senha_propria", nullable = false)
    private boolean senhaPropria = true;

    @Column(unique = true)
    private String username;

    @Column(name = "tipo_usuario")
    private String tipoUsuario;

    @Column(name = "email_verificado", nullable = false)
    private boolean emailVerificado;

    // Conta de demonstração: só olha
    private boolean demonstracao;

    // Pelo admin: não entra e a página pública some
    private boolean suspensa;

    @JsonIgnore
    @Column(name = "termos_aceitos_em")
    private Instant termosAceitosEm;

    private String idioma;

    @JsonIgnore
    @Column(name = "palco_escondido", nullable = false)
    private String palcoEscondido = "";

    @JsonIgnore
    @Column(name = "emails_desligados", nullable = false)
    private String emailsDesligados = "";

    private String foto;

    @JsonIgnore
    @Column(name = "foto_do_google", nullable = false)
    private boolean fotoDoGoogle;

    @JsonIgnore
    @Column(name = "calendario_hash")
    private String calendarioHash;

    @Column(name = "data_cadastro")
    private LocalDateTime dataCadastro = LocalDateTime.now();

    public boolean aceitouTermos() {
        return demonstracao || termosAceitosEm != null;
    }
}
