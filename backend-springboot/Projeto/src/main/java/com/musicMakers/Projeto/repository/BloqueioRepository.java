package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Bloqueio;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface BloqueioRepository extends JpaRepository<Bloqueio, Long> {

    // Entre pessoas vale para os dois lados
    @Query("SELECT COUNT(x) > 0 FROM Bloqueio x WHERE (x.usuario.id = :a AND x.pessoa.id = :b) OR (x.usuario.id = :b AND x.pessoa.id = :a)")
    boolean entre(Long a, Long b);

    boolean existsByUsuarioIdAndBandaId(Long usuarioId, Long bandaId);

    @Query("SELECT COUNT(x) > 0 FROM Bloqueio x, MembroBanda m WHERE m.banda.id = :bandaId AND m.gestor = true AND x.usuario = m.usuario AND x.pessoa.id = :pessoaId")
    boolean porGestorDa(Long bandaId, Long pessoaId);
}
