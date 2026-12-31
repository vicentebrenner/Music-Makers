package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Vaga;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface VagaRepository extends JpaRepository<Vaga, Long> {

    @Query("SELECT v FROM Vaga v JOIN FETCH v.banda WHERE v.banda.id = :bandaId ORDER BY v.id DESC")
    List<Vaga> listarPorBanda(Long bandaId);

    @Query("SELECT v FROM Vaga v WHERE v.banda.id = :bandaId AND v.status = 'ABERTA' AND (v.dataLimite IS NULL OR v.dataLimite >= :hoje) ORDER BY v.id DESC")
    List<Vaga> abertasDaBanda(Long bandaId, LocalDate hoje);

    // Os filtros chegam prontos para o LIKE. Vaga sem nível aceita qualquer um.
    @Query("""
            SELECT v FROM Vaga v JOIN FETCH v.banda b
            WHERE v.status = 'ABERTA' AND (v.dataLimite IS NULL OR v.dataLimite >= :hoje) AND b.testeDe IS NULL
              AND v.instrumento LIKE :instrumento
              AND (v.nivel IS NULL OR v.nivel LIKE :nivel)
              AND CAST(FUNCTION('sem_acento', COALESCE(v.cidade, '')) AS String) LIKE :cidade
              AND COALESCE(v.estado, '') LIKE :estado
              AND CAST(FUNCTION('sem_acento', COALESCE(b.generoMusical, '')) AS String) LIKE :estilo
              AND COALESCE(v.pagamento, '') LIKE :pagamento
              AND NOT EXISTS (SELECT 1 FROM Bloqueio x WHERE x.usuario.id = :eu AND x.banda = b)
              AND NOT EXISTS (SELECT 1 FROM MembroBanda m WHERE m.usuario.id = :eu AND m.banda = b)
            ORDER BY v.id DESC""")
    List<Vaga> procurar(LocalDate hoje, String instrumento, String nivel, String cidade, String estado, String estilo, String pagamento, Long eu, Limit limite);

    // Fecha a vaga quando já entrou na banda gente aprovada suficiente
    @Modifying
    @Query("""
            UPDATE Vaga v SET v.status = 'PREENCHIDA' WHERE v.banda.id = :bandaId AND v.status <> 'PREENCHIDA'
              AND EXISTS (SELECT 1 FROM Candidatura c WHERE c.vaga = v AND c.status = 'APROVADO' AND c.perfilMusico.usuario.id = :usuarioId)
              AND COALESCE(v.quantidade, 1) <= (SELECT COUNT(c) FROM Candidatura c, MembroBanda m
                  WHERE c.vaga = v AND c.status = 'APROVADO' AND m.banda.id = :bandaId AND m.usuario = c.perfilMusico.usuario)""")
    void fecharPreenchidas(Long bandaId, Long usuarioId);

    @Override
    @EntityGraph(attributePaths = "banda")
    Optional<Vaga> findById(Long id);
}
