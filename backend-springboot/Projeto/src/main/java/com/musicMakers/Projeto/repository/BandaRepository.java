package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Banda;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface BandaRepository extends JpaRepository<Banda, Long> {

    // Exclusão direta: membros, lançamentos e vagas saem pelo ON DELETE CASCADE do banco.
    @Modifying
    @Query("DELETE FROM Banda b WHERE b.id = :id")
    void excluir(Long id);
}
