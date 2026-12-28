package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.AlterarSenhaRequest;
import com.musicMakers.Projeto.domain.dto.UsuarioResumo;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.security.LimiteTentativas;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final MembroBandaRepository membroRepository;
    private final PasswordEncoder passwordEncoder;
    private final AutorizacaoService autorizacao;
    private final SessaoService sessoes;
    private final LimiteTentativas limite;
    private final JdbcTemplate banco;

    public List<UsuarioResumo> buscarMusicos(String termo) {
        autorizacao.exigirQueOrganize();
        String busca = termo == null ? "" : termo.trim().replaceFirst("^@", "");
        // Na demonstração entra qualquer um, sem conta
        return busca.isEmpty() || autorizacao.usuarioAtual().isDemonstracao() ? List.of() : usuarioRepository.buscarMusicos(busca, autorizacao.usuarioAtual().getId()).stream().map(UsuarioResumo::de).toList();
    }

    Usuario criar(String nome, String email, String senhaCifrada, String tipo, String idioma, boolean emailVerificado) {
        Usuario usuario = new Usuario();
        usuario.setNome(nome.trim());
        usuario.setEmail(email.trim().toLowerCase());
        usuario.setSenha(senhaCifrada);
        usuario.setTipoUsuario(tipo == null ? "MUSICO" : tipo);
        usuario.setIdioma(idioma);
        usuario.setEmailVerificado(emailVerificado);
        return usuarioRepository.save(usuario);
    }

    // O BCrypt vai até 72 bytes, e letra com acento ocupa dois.
    String cifrar(String senha) {
        if (senha.getBytes(StandardCharsets.UTF_8).length > 72) throw ApiException.invalido("Senha muito longa. Use menos letras com acento.");
        return passwordEncoder.encode(senha);
    }

    @Transactional
    public void alterarSenha(Long id, AlterarSenhaRequest dados) {
        Usuario usuario = confirmarSenha(id, dados.senhaAtual(), "Senha atual incorreta.");
        usuario.setSenha(cifrar(dados.novaSenha()));
        sessoes.encerrarTodas(id);
    }

    @Transactional
    public void alterarTipo(Long id, String tipo) {
        autorizacao.exigirProprioUsuario(id);
        buscar(id).setTipoUsuario(tipo);
    }

    @Transactional
    public void excluir(Long id, String senha) {
        autorizacao.exigirProprioUsuario(id);
        String email = buscar(id).getEmail();
        limite.verificar(email, "excluir" + id);
        try {
            confirmarSenha(id, senha, "Senha incorreta.");
        } catch (ApiException e) {
            limite.registrar(email, "excluir" + id);
            throw e;
        }
        if (membroRepository.ehUnicoGestorDeAlgumaBanda(id)) {
            throw ApiException.conflito("Você é o único gestor de uma banda. Exclua a banda antes de excluir a conta.");
        }
        // A parte do cachê fica na conta da banda, mas sem o nome de quem saiu.
        banco.update("UPDATE financeiro SET descricao = 'Cachê' WHERE pessoa_id = ?", id);
        usuarioRepository.excluir(id);
    }

    private Usuario confirmarSenha(Long id, String senha, String erro) {
        autorizacao.exigirProprioUsuario(id);
        Usuario usuario = buscar(id);
        if (!passwordEncoder.matches(senha, usuario.getSenha())) throw ApiException.invalido(erro);
        return usuario;
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Usuário não encontrado."));
    }
}
