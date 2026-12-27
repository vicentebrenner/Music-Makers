package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.LinkEmail;
import com.musicMakers.Projeto.domain.entity.LinkEmail.Tipo;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.LinkEmailRepository;
import com.musicMakers.Projeto.security.TokenAleatorio;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class LinkEmailService {

    private final LinkEmailRepository repository;
    private final EmailService emailService;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Transactional
    public boolean enviar(Usuario usuario, Tipo tipo) {
        LocalDateTime agora = LocalDateTime.now();
        // Um por minuto, para ninguém encher a caixa de entrada de outra pessoa.
        if (repository.existsByUsuarioIdAndTipoAndCriadoEmAfter(usuario.getId(), tipo, agora.minusMinutes(1))) return false;
        repository.apagar(usuario.getId(), tipo);
        String token = TokenAleatorio.novo();
        LinkEmail link = new LinkEmail();
        link.setUsuario(usuario);
        link.setTipo(tipo);
        link.setTokenHash(TokenAleatorio.hash(token));
        link.setCriadoEm(agora);
        link.setExpiraEm(agora.plusMinutes(tipo.getMinutos()));
        repository.save(link);
        // Depois do #, o token não vai para o servidor nem para os logs.
        emailService.enviar(tipo.name(), usuario, frontendUrl + tipo.getPagina() + "#token=" + token);
        return true;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Usuario usar(String token, Tipo tipo) {
        return repository.buscarValido(TokenAleatorio.hash(token.trim()), tipo, LocalDateTime.now())
                .map(LinkEmail::getUsuario)
                .filter(usuario -> repository.apagar(usuario.getId(), tipo) > 0)
                .orElseThrow(() -> ApiException.invalido("Este link é inválido, já foi usado ou expirou. Peça um novo."));
    }
}
