package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Sessao;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.repository.SessaoRepository;
import com.musicMakers.Projeto.security.TokenAleatorio;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SessaoService {

    public static final Duration VALIDADE = Duration.ofDays(30);
    private static final Duration LIMITE = Duration.ofDays(90);

    private final SessaoRepository repository;
    private final JdbcTemplate banco;

    public String abrir(Usuario usuario, boolean peloGoogle) {
        LocalDateTime agora = LocalDateTime.now();
        repository.encerrarAnterioresA(usuario.getId(), agora);
        String token = TokenAleatorio.novo();
        Sessao sessao = new Sessao();
        sessao.setUsuario(usuario);
        sessao.setTokenHash(TokenAleatorio.hash(token));
        sessao.setCriadaEm(agora);
        sessao.setExpiraEm(agora.plus(VALIDADE));
        sessao.setPeloGoogle(peloGoogle);
        repository.save(sessao);
        return token;
    }

    public Optional<Sessao> ler(String token) {
        return repository.buscarValida(TokenAleatorio.hash(token), LocalDateTime.now());
    }

    // No máximo uma vez por dia, e nunca além de 90 dias do login.
    public boolean renovar(Sessao sessao) {
        LocalDateTime ate = LocalDateTime.now().plus(VALIDADE);
        LocalDateTime limite = sessao.getCriadaEm().plus(LIMITE);
        if (ate.isAfter(limite)) ate = limite;
        if (ate.isBefore(sessao.getExpiraEm().plusDays(1))) return false;
        repository.renovar(sessao.getId(), ate);
        return true;
    }

    public void encerrar(String token) {
        repository.encerrar(TokenAleatorio.hash(token));
    }

    // Aparelho que perdeu a sessão também para de receber as notificações.
    public void encerrarTodas(Long usuarioId) {
        banco.update("DELETE FROM inscricao_push WHERE usuario_id = ?", usuarioId);
        repository.encerrarTodas(usuarioId);
    }
}
