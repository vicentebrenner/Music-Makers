package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.exception.ApiException;

import java.util.Set;

// As senhas que qualquer um tenta primeiro
final class SenhaFraca {

    private static final Set<String> COMUNS = Set.of("12345678", "123456789", "1234567890", "0123456789", "12345678910", "87654321", "987654321", "10203040", "1020304050",
            "password", "password1", "password123", "passw0rd", "welcome1", "letmein1", "iloveyou", "sunshine", "princess", "football", "baseball", "superman", "starwars",
            "trustno1", "whatever", "computer", "internet", "qwertyui", "qwertyuiop", "qwerty12", "qwerty123", "1q2w3e4r", "1q2w3e4r5t", "1qaz2wsx", "q1w2e3r4", "asdfghjk",
            "asdfghjkl", "zxcvbnm1", "abc12345", "abcd1234", "abcdefgh", "a1b2c3d4", "senha123", "senha1234", "senha12345", "senha12345678", "minhasenha", "mudar123",
            "admin123", "administrador", "teamo123", "euteamo1", "euteamo123", "jesus123", "jesuscristo", "deusefiel", "deus1234", "brasil123", "familia123", "flamengo",
            "corinthians", "palmeiras", "saopaulo", "gremio123", "internacional", "musicmakers", "musica123", "guitarra", "violao123");

    private SenhaFraca() {
    }

    static void recusar(String senha, String email) {
        String s = senha.trim().toLowerCase(), e = email.trim().toLowerCase();
        if (s.equals(e) || s.equals(e.split("@")[0])) throw ApiException.invalido("A senha não pode ser o seu e-mail.");
        // aaaaaaaa, 12121212, abcabcabc
        if (COMUNS.contains(s) || s.matches("(.{1,4})\\1+")) throw ApiException.invalido("Esta senha é muito comum. Escolha outra.");
    }
}
