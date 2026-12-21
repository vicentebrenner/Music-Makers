package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.LinkEmail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.Optional;

public interface LinkEmailRepository extends JpaRepository<LinkEmail, Long> {

    @Query("SELECT l FROM LinkEmail l JOIN FETCH l.usuario WHERE l.tokenHash = :hash AND l.tipo = :tipo AND l.expiraEm > :agora")
    Optional<LinkEmail> buscarValido(String hash, LinkEmail.Tipo tipo, LocalDateTime agora);

    boolean existsByUsuarioIdAndTipoAndCriadoEmAfter(Long usuarioId, LinkEmail.Tipo tipo, LocalDateTime limite);

    @Modifying
    @Query("DELETE FROM LinkEmail l WHERE l.usuario.id = :usuarioId AND l.tipo = :tipo")
    int apagar(Long usuarioId, LinkEmail.Tipo tipo);
}
