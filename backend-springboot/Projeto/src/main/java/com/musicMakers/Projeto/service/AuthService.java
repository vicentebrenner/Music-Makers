package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.CadastroRequest;
import com.musicMakers.Projeto.domain.dto.GoogleRequest;
import com.musicMakers.Projeto.domain.dto.LoginRequest;
import com.musicMakers.Projeto.domain.dto.LoginResponse;
import com.musicMakers.Projeto.domain.dto.StatusResponse;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.ConviteBandaRepository;
import com.musicMakers.Projeto.repository.MembroBandaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import com.musicMakers.Projeto.security.GoogleLogin;
import com.musicMakers.Projeto.security.LimiteTentativas;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final MembroBandaRepository membroRepository;
    private final ConviteBandaRepository conviteRepository;
    private final PerfilMusicoRepository perfilRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final LimiteTentativas limite;
    private final GoogleLogin google;
    private final AutorizacaoService autorizacao;

    private String hashFalso;

    // E-mail sem cadastro precisa levar o mesmo tempo que senha errada.
    @PostConstruct
    void prepararHashFalso() {
        hashFalso = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public LoginResponse entrar(LoginRequest dados, String ip) {
        return abrirSessao(autenticar(dados, ip));
    }

    public Usuario autenticar(LoginRequest dados, String ip) {
        limite.verificar(dados.email(), ip);
        Optional<Usuario> usuario = usuarioRepository.findFirstByEmailIgnoreCase(dados.email().trim());
        if (!passwordEncoder.matches(dados.senha(), usuario.map(Usuario::getSenha).orElse(hashFalso)) || usuario.isEmpty()) {
            limite.registrar(dados.email(), ip);
            throw ApiException.naoAutenticado("E-mail ou senha inválidos.");
        }
        return usuario.get();
    }

    public void cadastrar(CadastroRequest dados) {
        if (usuarioRepository.existsByEmailIgnoreCase(dados.email().trim())) throw ApiException.conflito("E-mail já cadastrado.");
        criar(dados.nome(), dados.email(), dados.senha(), dados.tipoUsuario() == null ? "MUSICO" : dados.tipoUsuario());
    }

    public LoginResponse entrarComGoogle(GoogleRequest dados) {
        return abrirSessao(autenticarComGoogle(dados));
    }

    public Usuario autenticarComGoogle(GoogleRequest dados) {
        var pessoa = google.verificar(dados.credential());
        var existente = usuarioRepository.findFirstByEmailIgnoreCase(pessoa.email());
        if (existente.isPresent()) {
            // Outra pessoa pode ter criado a conta com este e-mail antes do dono.
            if (!existente.get().isEmailVerificado()) {
                throw ApiException.acessoNegado("Já existe uma conta com este e-mail, ainda sem confirmação. Use \"Esqueci a senha\" para recuperar o acesso.");
            }
            return existente.get();
        }
        Usuario novo = criar(pessoa.nome() == null ? pessoa.email() : pessoa.nome(), pessoa.email(), UUID.randomUUID().toString(),
                dados.tipoUsuario() == null ? "MUSICO" : dados.tipoUsuario());
        novo.setEmailVerificado(true);
        novo.setTema(dados.tema());
        novo.setIdioma(dados.idioma());
        return usuarioRepository.save(novo);
    }

    public StatusResponse status() {
        return status(autorizacao.usuarioAtual());
    }

    public StatusResponse status(Usuario u) {
        var membro = membroRepository.findFirstByUsuarioIdOrderById(u.getId());
        return new StatusResponse(u.getId(), u.getNome(), u.getUsername(), u.getEmail(), u.getCorAvatar(), u.getTipoUsuario(),
                membro.map(MembroBanda::getId).orElse(null), membro.map(m -> m.getBanda().getId()).orElse(null),
                membro.map(MembroBanda::getGestor).orElse(false),
                conviteRepository.countByUsuarioConvidadoIdAndStatus(u.getId(), "PENDENTE"), u.getTema(), u.getIdioma(),
                membro.isPresent() || perfilRepository.existsByUsuarioIdAndInstrumentosPrincipaisIsNotNullAndCidadeIsNotNull(u.getId()));
    }

    private Usuario criar(String nome, String email, String senha, String tipo) {
        Usuario usuario = new Usuario();
        usuario.setNome(nome.trim());
        usuario.setEmail(email.trim().toLowerCase());
        usuario.setSenha(passwordEncoder.encode(senha));
        usuario.setTipoUsuario(tipo);
        return usuarioRepository.save(usuario);
    }

    private LoginResponse abrirSessao(Usuario u) {
        var membro = membroRepository.findFirstByUsuarioIdOrderById(u.getId());
        return new LoginResponse(tokenService.gerar(u), u.getId(), u.getNome(), u.getUsername(), u.getCorAvatar(), u.getTipoUsuario(),
                membro.map(MembroBanda::getId).orElse(null), membro.map(m -> m.getBanda().getId()).orElse(null),
                membro.map(MembroBanda::getGestor).orElse(false));
    }
}
