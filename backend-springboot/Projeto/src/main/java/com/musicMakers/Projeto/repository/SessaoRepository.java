package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Sessao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

public interface SessaoRepository extends JpaRepository<Sessao, Long> {

    @Query("SELECT s FROM Sessao s JOIN FETCH s.usuario WHERE s.tokenHash = :hash AND s.expiraEm > :agora AND s.usuario.suspensa = false")
    Optional<Sessao> buscarValida(String hash, LocalDateTime agora);

    @Transactional
    @Modifying
    @Query("UPDATE Sessao s SET s.expiraEm = :ate WHERE s.id = :id")
    void renovar(Long id, LocalDateTime ate);

    @Transactional
    @Modifying
    @Query("DELETE FROM Sessao s WHERE s.tokenHash = :hash")
    void encerrar(String hash);

    @Transactional
    @Modifying
    @Query("DELETE FROM Sessao s WHERE s.usuario.id = :usuarioId AND s.expiraEm < :limite")
    void encerrarAnterioresA(Long usuarioId, LocalDateTime limite);

    @Transactional
    @Modifying
    @Query("DELETE FROM Sessao s WHERE s.usuario.id = :usuarioId")
    void encerrarTodas(Long usuarioId);
}
