package com.musicMakers.Projeto.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import com.musicMakers.Projeto.domain.entity.Banda;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.Optional;

public interface BandaRepository extends JpaRepository<Banda, Long> {

    Optional<Banda> findByConviteTokenAndConviteExpiraAfter(String token, LocalDateTime agora);

    Optional<Banda> findByEndereco(String endereco);

    boolean existsByEnderecoAndIdNot(String endereco, Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Banda b WHERE b.id = :id")
    Banda travar(Long id);

    // Exclusão direta: membros, lançamentos e vagas saem pelo ON DELETE CASCADE do banco.
    @Modifying
    @Query("DELETE FROM Banda b WHERE b.id = :id")
    void excluir(Long id);
}
