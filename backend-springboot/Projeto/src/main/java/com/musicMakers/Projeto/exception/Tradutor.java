package com.musicMakers.Projeto.exception;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;

// As mensagens nascem em português no código; erros-en.json tem a versão em inglês de cada uma.
@Component
public class Tradutor {

    private final Map<String, String> ingles;

    public Tradutor(ObjectMapper json) throws IOException {
        try (var arquivo = new ClassPathResource("erros-en.json").getInputStream()) {
            this.ingles = json.readValue(arquivo, new TypeReference<>() {
            });
        }
    }

    public String traduzir(String mensagem, Locale idioma) {
        return "en".equals(idioma.getLanguage()) ? ingles.getOrDefault(mensagem, mensagem) : mensagem;
    }
}
