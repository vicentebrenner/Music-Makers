package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.exception.ApiException;

import java.text.Normalizer;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;
import java.util.stream.Collectors;
import java.util.stream.Stream;

final class Campos {

    private static final int MAXIMO_VIDEOS = 6;

    private Campos() {
    }

    static <T> void seInformado(T valor, Consumer<T> campo) {
        if (valor != null) campo.accept(valor);
    }

    static String limpar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    // Ano digitado errado, como 0026, some do período que a tela mostra.
    static LocalDate data(LocalDate data) {
        LocalDate hoje = LocalDate.now();
        if (data != null && (data.isBefore(hoje.minusYears(10)) || data.isAfter(hoje.plusYears(5)))) {
            throw ApiException.invalido("Confira a data.");
        }
        return data;
    }

    static String semAcento(String texto) {
        return Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase();
    }

    // "Violão, Guitarra e voz" vira três partes, sem acento nem maiúscula.
    static Set<String> partes(String texto) {
        return texto == null ? Set.of() : Stream.of(semAcento(texto).split("[,/;]| e ")).map(String::trim).filter(p -> !p.isEmpty())
                .collect(Collectors.toSet());
    }

    // Um link por linha.
    static String videos(String texto) {
        List<String> links = texto.lines().map(String::trim).filter(l -> !l.isEmpty()).distinct().toList();
        if (links.size() > MAXIMO_VIDEOS) throw ApiException.invalido("Escolha até 6 vídeos.");
        if (!links.stream().allMatch(l -> l.length() <= 300 && l.matches("https?://[^\\s<>\"]+"))) {
            throw ApiException.invalido("Cada vídeo deve ser um link que começa com https://.");
        }
        return String.join("\n", links);
    }

    // O fim dos links /m/usuario e /b/banda.
    static String endereco(String texto) {
        String limpo = limpar(texto);
        if (limpo == null) return null;
        String endereco = limpo.toLowerCase();
        if (!endereco.matches("[a-z0-9_-]{3,30}")) throw ApiException.invalido("Use de 3 a 30 letras sem acento, números, hífen ou sublinhado.");
        return endereco;
    }

    // A tela abriu uma versão, e outra pessoa salvou no meio. Se o que chegou já é o que está salvo, é a mesma mudança
    // mandada de novo porque a resposta se perdeu
    static void exigirVersao(Integer aberta, int antes, int depois) {
        if (aberta != null && aberta != antes && antes != depois) throw ApiException.outraPessoaMudou();
    }
}
