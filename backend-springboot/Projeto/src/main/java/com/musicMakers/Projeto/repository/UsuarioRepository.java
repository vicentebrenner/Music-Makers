package com.musicMakers.Projeto.repository;

import com.musicMakers.Projeto.domain.entity.Usuario;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findFirstByEmailIgnoreCase(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM Usuario u WHERE u.id = :id")
    Usuario travar(Long id);

    Optional<Usuario> findByCalendarioHash(String hash);

    boolean existsByUsernameIgnoreCaseAndIdNot(String username, Long id);

    @Query("""
            SELECT u FROM Usuario u
            WHERE u.demonstracao = false AND u.suspensa = false AND u.emailVerificado = true AND (LOWER(u.email) = LOWER(:termo) OR LOWER(u.username) = LOWER(:termo)
              OR (u.tipoUsuario = 'MUSICO' AND (LOCATE(LOWER(:termo), LOWER(u.nome)) > 0
                OR LOCATE(LOWER(:termo), LOWER(u.username)) > 0)))
              AND NOT EXISTS (SELECT 1 FROM Bloqueio x WHERE (x.usuario = u AND x.pessoa.id = :eu) OR (x.usuario.id = :eu AND x.pessoa = u))
            ORDER BY u.nome
            LIMIT 20""")
    List<Usuario> buscarMusicos(String termo, Long eu);

    @Query("SELECT u FROM Usuario u WHERE u.demonstracao = false AND u.suspensa = false AND u.emailVerificado = true")
    List<Usuario> paraAvisar();

    @Modifying
    @Query("DELETE FROM Usuario u WHERE u.id = :id")
    void excluir(Long id);
}
