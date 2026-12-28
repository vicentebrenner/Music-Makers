package com.musicMakers.Projeto;

import com.musicMakers.Projeto.exception.Tradutor;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Locale;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;

class TradutorTest {

    private static final Pattern FRASE = Pattern.compile("\"([A-ZÀ-Ú](?:[^\"\\\\]|\\\\\")* (?:[^\"\\\\]|\\\\\")*\\.)\"");

    @Test
    void todaMensagemDeErroTemVersaoEmIngles() throws IOException {
        var tradutor = new Tradutor(JsonMapper.shared());
        var frases = new ArrayList<String>();
        try (var arquivos = Files.walk(Path.of("src/main/java"))) {
            // Os textos dos e-mails já estão nos dois idiomas.
            for (Path arquivo : arquivos.filter(a -> a.toString().endsWith(".java") && !a.endsWith("AvisoAgenda.java") && !a.endsWith("EmailService.java")).toList()) {
                for (String linha : Files.readAllLines(arquivo)) {
                    if (linha.contains("return \"Se o e-mail informado")) continue;
                    FRASE.matcher(linha).results().forEach(r -> frases.add(r.group(1).replace("\\\"", "\"")));
                }
            }
        }
        assertThat(frases).hasSizeGreaterThan(50);
        assertThat(frases).filteredOn(frase -> tradutor.traduzir(frase, Locale.ENGLISH).equals(frase)).isEmpty();
        assertThat(tradutor.traduzir("Informe o nome.", Locale.of("pt", "BR"))).isEqualTo("Informe o nome.");
    }
}
