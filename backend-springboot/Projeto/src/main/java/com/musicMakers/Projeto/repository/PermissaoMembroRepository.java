package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.PermissaoMembro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface PermissaoMembroRepository extends JpaRepository<PermissaoMembro, Long> {

    List<PermissaoMembro> findByMembroBandaId(Long membroId);

    List<PermissaoMembro> findByMembroBanda_BandaId(Long bandaId);

    boolean existsByMembroBandaIdAndModuloAndPermitidoTrue(Long membroId, String modulo);

    @Modifying
    @Query("DELETE FROM PermissaoMembro p WHERE p.membroBanda.id = :membroId")
    void excluirDoMembro(Long membroId);
}
