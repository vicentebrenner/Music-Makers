package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

// O texto é montado no site, no idioma de quem lê.
@Entity
@Getter
@Setter
@Table(name = "historico")
public class Historico {

    public enum Tela {AGENDA, REPERTORIO, CAIXA, BANDA, VAGAS, NEGOCIACOES}

    @Getter
    @RequiredArgsConstructor
    public enum Tipo {
        EVENTO_CRIADO(Tela.AGENDA), EVENTO_MUDADO(Tela.AGENDA), EVENTO_EXCLUIDO(Tela.AGENDA), SETLIST_MUDADO(Tela.AGENDA),
        MUSICA_CRIADA(Tela.REPERTORIO), MUSICA_MUDADA(Tela.REPERTORIO), MUSICA_EXCLUIDA(Tela.REPERTORIO),
        ARQUIVO_ENVIADO(Tela.REPERTORIO), ARQUIVO_EXCLUIDO(Tela.REPERTORIO),
        LANCAMENTO_CRIADO(Tela.CAIXA), LANCAMENTO_MUDADO(Tela.CAIXA), LANCAMENTO_EXCLUIDO(Tela.CAIXA),
        COMPROVANTE_ENVIADO(Tela.CAIXA), COMPROVANTE_EXCLUIDO(Tela.CAIXA), CACHE_MUDADO(Tela.CAIXA),
        BANDA_MUDADA(Tela.BANDA), FOTO_TROCADA(Tela.BANDA), FOTO_EXCLUIDA(Tela.BANDA),
        INTEGRANTE_ENTROU(Tela.BANDA), INTEGRANTE_SAIU(Tela.BANDA), INTEGRANTE_MUDADO(Tela.BANDA), INTEGRANTE_REMOVIDO(Tela.BANDA),
        BANDA_PASSADA(Tela.BANDA), GESTOR_VENCEU(Tela.BANDA),
        CONVITE_ENVIADO(Tela.BANDA), CONVITE_CANCELADO(Tela.BANDA), CONVITE_RECUSADO(Tela.BANDA), LINK_CRIADO(Tela.BANDA), LINK_DESLIGADO(Tela.BANDA),
        VAGA_CRIADA(Tela.VAGAS), VAGA_MUDADA(Tela.VAGAS), VAGA_EXCLUIDA(Tela.VAGAS), CANDIDATURA_APROVADA(Tela.VAGAS), CANDIDATURA_RECUSADA(Tela.VAGAS),
        NEGOCIACAO_CRIADA(Tela.NEGOCIACOES), NEGOCIACAO_MUDADA(Tela.NEGOCIACOES), NEGOCIACAO_EXCLUIDA(Tela.NEGOCIACOES);

        private final Tela tela;
    }

    public record Mudanca(String campo, String de, String para) {
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banda_id", nullable = false)
    private Banda banda;

    // Quem fez. Vazio quando a conta foi excluída
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pessoa_id")
    private Usuario pessoa;

    // Em quem mexeu: o nome fica fora do item, para sumir junto com a conta
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "alvo_id")
    private Usuario alvo;

    @Enumerated(EnumType.STRING)
    private Tipo tipo;

    private String item;
    private LocalDateTime quando;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<Mudanca> mudancas;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();
}
