package com.musicMakers.Projeto.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Getter
@Setter
@Table(name = "membro_banda")
public class MembroBanda {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banda_id")
    private Banda banda;

    private String funcao; // Ex: Guitarrista
    private Boolean gestor;

    // Um por banda, sempre gestor. Só ele exclui a banda, tira o cargo de outro gestor e passa a banda adiante
    private boolean dono;

    // Último dia do gestor temporário
    @Column(name = "gestor_ate")
    private LocalDate gestorAte;

    public boolean ehGestor() {
        return Boolean.TRUE.equals(gestor) && (gestorAte == null || !gestorAte.isBefore(LocalDate.now()));
    }
}
