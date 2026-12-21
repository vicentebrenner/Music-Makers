package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.NovaSenhaRequest;
import com.musicMakers.Projeto.domain.entity.PasswordResetToken;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.PasswordResetTokenRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.LimiteTentativas;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
@RequiredArgsConstructor
public class PasswordResetService {

    private static final int VALIDADE_MINUTOS = 30;
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final UsuarioRepository usuarioRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final LimiteTentativas limite;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Transactional
    public String solicitar(String email, String ip) {
        limite.verificar(email, ip);
        limite.registrar(email, ip);
        usuarioRepository.findFirstByEmailIgnoreCase(email.trim()).ifPresent(usuario -> {
            byte[] bytes = new byte[32];
            ALEATORIO.nextBytes(bytes);
            String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

            PasswordResetToken registro = new PasswordResetToken();
            registro.setUsuario(usuario);
            registro.setTokenHash(hash(token));
            registro.setDataExpiracao(LocalDateTime.now().plusMinutes(VALIDADE_MINUTOS));
            registro.setUsado(false);
            tokenRepository.save(registro);
            emailService.enviarRedefinicaoSenha(usuario.getEmail(), usuario.getNome(), frontendUrl + "/redefinir.html?token=" + token);
        });
        return "Se o e-mail informado estiver cadastrado, você receberá um link de redefinição em instantes.";
    }

    @Transactional
    public void redefinir(NovaSenhaRequest dados) {
        PasswordResetToken token = tokenRepository.findByTokenHash(hash(dados.token().trim()))
                .filter(t -> !t.getUsado() && t.getDataExpiracao().isAfter(LocalDateTime.now()))
                .orElseThrow(() -> ApiException.invalido("Este link é inválido, já foi usado ou expirou. Peça um novo."));
        token.getUsuario().setSenha(passwordEncoder.encode(dados.novaSenha()));
        token.setUsado(true);
    }

    private String hash(String valor) {
        try {
            return Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-256").digest(valor.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
