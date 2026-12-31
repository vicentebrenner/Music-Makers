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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

// Nenhuma resposta daqui revela se um e-mail tem cadastro.
@Service
@RequiredArgsConstructor
public class ContaService {

    private final UsuarioRepository usuarioRepository;
    private final LinkEmailService links;
    private final SessaoService sessoes;
    private final UsuarioService usuarios;
    private final LimiteTentativas limite;
    private final AutorizacaoService autorizacao;

    @Transactional
    public void cadastrar(CadastroRequest dados, String ip) {
        contarPedido(dados.email(), ip);
        String senha = usuarios.cifrar(dados.senha(), dados.email());
        var existente = usuarioRepository.findFirstByEmailIgnoreCase(dados.email().trim());
        if (existente.isPresent()) {
            links.enviar(existente.get(), Tipo.REDEFINIR);
            return;
        }
        Usuario usuario = usuarios.criar(dados.nome(), dados.email(), senha, dados.tipoUsuario(), dados.idioma(), false);
        if (Boolean.TRUE.equals(dados.aceitaTermos())) usuario.setTermosAceitosEm(Instant.now());
        links.enviar(usuario, Tipo.VERIFICAR);
    }

    @Transactional
    public void reenviarVerificacao(String email, String ip) {
        contarPedido(email, ip);
        usuarioRepository.findFirstByEmailIgnoreCase(email.trim())
                .filter(usuario -> !usuario.isEmailVerificado())
                .ifPresent(usuario -> links.enviar(usuario, Tipo.VERIFICAR));
    }

    @Transactional
    public Usuario verificarEmail(String token) {
        Usuario usuario = links.usar(token, Tipo.VERIFICAR);
        usuario.setEmailVerificado(true);
        return usuario;
    }

    @Transactional
    public void esqueciSenha(String email, String ip) {
        contarPedido(email, ip);
        usuarioRepository.findFirstByEmailIgnoreCase(email.trim()).ifPresent(usuario -> links.enviar(usuario, Tipo.REDEFINIR));
    }

    @Transactional
    public Usuario redefinirSenha(NovaSenhaRequest dados) {
        Usuario usuario = links.usar(dados.token(), Tipo.REDEFINIR);
        usuario.setSenha(usuarios.cifrar(dados.novaSenha(), usuario.getEmail()));
        usuario.setSenhaPropria(true);
        usuario.setEmailVerificado(true);
        sessoes.encerrarTodas(usuario.getId());
        return usuario;
    }

    public Usuario trocarSenha(AlterarSenhaRequest dados) {
        Usuario usuario = autorizacao.usuarioAtual();
        limite.verificar(usuario.getEmail(), "troca" + usuario.getId());
        limite.registrar(usuario.getEmail(), "troca" + usuario.getId());
        usuarios.alterarSenha(usuario.getId(), dados);
        return usuario;
    }

    @Transactional
    public void salvarPreferencias(PreferenciasRequest dados) {
        Usuario usuario = usuarioRepository.findById(autorizacao.usuarioAtual().getId()).orElseThrow();
        Campos.seInformado(dados.nome(), n -> usuario.setNome(n.trim()));
        Campos.seInformado(dados.idioma(), usuario::setIdioma);
        Campos.seInformado(dados.palcoEscondido(), usuario::setPalcoEscondido);
        Campos.seInformado(dados.emailsDesligados(), usuario::setEmailsDesligados);
    }

    @Transactional
    public void aceitarTermos() {
        usuarioRepository.findById(autorizacao.usuarioAtual().getId()).orElseThrow().setTermosAceitosEm(Instant.now());
    }

    private void contarPedido(String email, String ip) {
        limite.verificar(email, ip);
        limite.registrar(email, ip);
        limite.registrarEmail(email, ip);
    }
}
