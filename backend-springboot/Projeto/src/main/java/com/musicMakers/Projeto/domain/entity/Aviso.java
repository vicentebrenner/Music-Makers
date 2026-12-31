package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDateTime;

// O texto é montado no site, no idioma de quem lê.
@Entity
@Getter
@Setter
@Table(name = "aviso")
public class Aviso {

    public enum Tipo {
        CONVITE, CONVITE_ACEITO, CONVITE_RECUSADO, CANDIDATURA, CANDIDATURA_APROVADA, CANDIDATURA_RECUSADA,
        EVENTO_NOVO, EVENTO_MUDOU, EVENTO_CANCELADO, PRESENCA, VAGA,
        EVENTO_LEMBRETE, EVENTO_COBRADO, BANDA_PASSADA, INTEGRANTE_SAIU, SAIU_COM_CACHE,
        NEGOCIACAO_PASSO, NEGOCIACAO_PARADA,
        COMUNICADO, FORA_DO_AR, DENUNCIA
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    // Vazia quando quem avisa é o próprio app
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banda_id")
    private Banda banda;

    // Quem causou o aviso
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pessoa_id")
    private Usuario pessoa;

    @Enumerated(EnumType.STRING)
    private Tipo tipo;

    @Column(name = "alvo_id")
    private Long alvoId;

    private String assunto;
    private LocalDateTime quando;

    @Enumerated(EnumType.STRING)
    private Presenca.Resposta resposta;

    private boolean lido;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();
}
