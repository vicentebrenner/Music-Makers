package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.AlterarSenhaRequest;
import com.musicMakers.Projeto.domain.dto.CadastroRequest;
import com.musicMakers.Projeto.domain.dto.NovaSenhaRequest;
import com.musicMakers.Projeto.domain.dto.PreferenciasRequest;
import com.musicMakers.Projeto.domain.entity.LinkEmail.Tipo;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.security.LimiteTentativas;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Nenhuma resposta daqui revela se um e-mail tem cadastro.
@Service
@RequiredArgsConstructor
public class ContaService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final LinkEmailService links;
    private final SessaoService sessoes;
    private final UsuarioService usuarios;
    private final LimiteTentativas limite;
    private final AutorizacaoService autorizacao;

    @Transactional
    public void cadastrar(CadastroRequest dados, String ip) {
        contarPedido(dados.email(), ip);
        String senha = passwordEncoder.encode(dados.senha());
        var existente = usuarioRepository.findFirstByEmailIgnoreCase(dados.email().trim());
        if (existente.isPresent()) {
            links.enviar(existente.get(), Tipo.REDEFINIR);
            return;
        }
        Usuario usuario = new Usuario();
        usuario.setNome(dados.nome().trim());
        usuario.setEmail(dados.email().trim().toLowerCase());
        usuario.setSenha(senha);
        usuario.setTipoUsuario(dados.tipoUsuario() == null ? "MUSICO" : dados.tipoUsuario());
        usuario.setIdioma(dados.idioma());
        usuario.setTema(dados.tema());
        links.enviar(usuarioRepository.save(usuario), Tipo.VERIFICAR);
    }

    @Transactional
    public void reenviarVerificacao(String email, String ip) {
        contarPedido(email, ip);
        usuarioRepository.findFirstByEmailIgnoreCase(email.trim())
                .filter(usuario -> !usuario.isEmailVerificado())
                .ifPresent(usuario -> links.enviar(usuario, Tipo.VERIFICAR));
    }

    @Transactional
    public void verificarEmail(String token) {
        links.usar(token, Tipo.VERIFICAR).setEmailVerificado(true);
    }

    @Transactional
    public void esqueciSenha(String email, String ip) {
        contarPedido(email, ip);
        usuarioRepository.findFirstByEmailIgnoreCase(email.trim()).ifPresent(usuario -> links.enviar(usuario, Tipo.REDEFINIR));
    }

    @Transactional
    public void redefinirSenha(NovaSenhaRequest dados) {
        Usuario usuario = links.usar(dados.token(), Tipo.REDEFINIR);
        usuario.setSenha(passwordEncoder.encode(dados.novaSenha()));
        usuario.setEmailVerificado(true);
        sessoes.encerrarTodas(usuario.getId());
    }

    public Usuario trocarSenha(AlterarSenhaRequest dados) {
        Usuario usuario = autorizacao.usuarioAtual();
        limite.verificar(usuario.getEmail(), "troca");
        limite.registrar(usuario.getEmail(), "troca");
        usuarios.alterarSenha(usuario.getId(), dados);
        return usuario;
    }

    @Transactional
    public void salvarPreferencias(PreferenciasRequest dados) {
        Usuario usuario = usuarioRepository.findById(autorizacao.usuarioAtual().getId()).orElseThrow();
        Campos.seInformado(dados.tema(), usuario::setTema);
        Campos.seInformado(dados.idioma(), usuario::setIdioma);
    }

    private void contarPedido(String email, String ip) {
        limite.verificar(email, ip);
        limite.registrar(email, ip);
    }
}
