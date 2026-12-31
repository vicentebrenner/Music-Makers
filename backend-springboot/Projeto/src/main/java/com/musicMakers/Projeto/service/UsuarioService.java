package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.AlterarSenhaRequest;
import com.musicMakers.Projeto.domain.dto.ExcluirContaRequest;
import com.musicMakers.Projeto.domain.dto.UsuarioResumo;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.security.GoogleLogin;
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
    private final PerfilMusicoRepository perfilRepository;
    private final BandaRepository bandaRepository;
    private final PasswordEncoder passwordEncoder;
    private final AutorizacaoService autorizacao;
    private final SessaoService sessoes;
    private final LimiteTentativas limite;
    private final GoogleLogin google;
    private final JdbcTemplate banco;

    public List<UsuarioResumo> buscarMusicos(String termo) {
        autorizacao.exigirQueOrganize();
        limite.registrarBuscaDePessoa(autorizacao.usuarioAtual().getId());
        var achados = achar(termo);
        var abertos = perfilRepository.comPaginaAberta(achados.stream().map(Usuario::getId).toList());
        return achados.stream().map(u -> UsuarioResumo.de(u, abertos.contains(u.getId()))).toList();
    }

    List<Usuario> achar(String termo) {
        String busca = termo == null ? "" : termo.trim().replaceFirst("^@", "");
        // Com uma letra dava para folhear todo mundo. Na demonstração entra qualquer um, sem conta
        return busca.length() < 3 || autorizacao.usuarioAtual().isDemonstracao() ? List.of() : usuarioRepository.buscarMusicos(busca, autorizacao.usuarioAtual().getId());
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
    String cifrar(String senha, String email) {
        SenhaFraca.recusar(senha, email);
        if (senha.getBytes(StandardCharsets.UTF_8).length > 72) throw ApiException.invalido("Senha muito longa. Use menos letras com acento.");
        return passwordEncoder.encode(senha);
    }

    @Transactional
    public void alterarSenha(Long id, AlterarSenhaRequest dados) {
        Usuario usuario = confirmarDono(id, dados.senhaAtual(), dados.credential(), "Senha atual incorreta.");
        usuario.setSenha(cifrar(dados.novaSenha(), usuario.getEmail()));
        usuario.setSenhaPropria(true);
        sessoes.encerrarTodas(id);
    }

    @Transactional
    public void alterarTipo(Long id, String tipo) {
        autorizacao.exigirProprioUsuario(id);
        buscar(id).setTipoUsuario(tipo);
    }

    @Transactional
    public void excluir(Long id, ExcluirContaRequest dados) {
        autorizacao.exigirProprioUsuario(id);
        String email = buscar(id).getEmail();
        limite.verificar(email, "excluir" + id);
        try {
            confirmarDono(id, dados.senha(), dados.credential(), "Senha incorreta.");
        } catch (ApiException e) {
            limite.registrar(email, "excluir" + id);
            throw e;
        }
        // Banda em que só a pessoa está sai junto, desde que a tela tenha avisado
        var bandas = membroRepository.bandasDoDono(id);
        if (!bandas.stream().allMatch(b -> dados.bandas() != null && dados.bandas().contains(b) && membroRepository.countByBandaId(b) == 1)) {
            throw ApiException.conflito("Você é dono de uma banda. Na tela Banda, passe ela para outra pessoa ou exclua, e tente de novo.");
        }
        bandas.forEach(bandaRepository::excluir);
        // A parte do cachê fica na conta da banda, mas sem o nome de quem saiu.
        banco.update("UPDATE financeiro SET descricao = 'Cachê' WHERE pessoa_id = ?", id);
        usuarioRepository.excluir(id);
    }

    // Quem entra pelo Google pode não ter senha: vale entrar de novo por lá, com o mesmo e-mail
    private Usuario confirmarDono(Long id, String senha, String credential, String erro) {
        autorizacao.exigirProprioUsuario(id);
        Usuario usuario = buscar(id);
        if (credential != null) {
            if (!ehDoGoogle(usuario, credential)) throw ApiException.invalido("Use a conta do Google com o mesmo e-mail desta conta.");
        } else if (senha == null || !passwordEncoder.matches(senha, usuario.getSenha())) {
            throw ApiException.invalido(erro);
        }
        return usuario;
    }

    // Aqui um 401 encerraria a sessão no site
    private boolean ehDoGoogle(Usuario usuario, String credential) {
        try {
            return usuario.getEmail().equalsIgnoreCase(google.verificar(credential).email());
        } catch (ApiException e) {
            return false;
        }
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Usuário não encontrado."));
    }
}
