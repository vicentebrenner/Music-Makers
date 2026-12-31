package com.musicMakers.Projeto.config;

import org.springframework.boot.jackson.JacksonComponent;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.deser.jdk.StringDeserializer;
import tools.jackson.databind.deser.std.StdScalarDeserializer;

// Texto só com caracteres que não aparecem conta como vazio, em qualquer campo que chega do site
@JacksonComponent
class TextoVisivel extends StdScalarDeserializer<String> {

    // Letras coreanas de preenchimento e a célula vazia do braile: o Java não as vê como espaço
    private static final String VAZIOS = "\u115F\u1160\u3164\uFFA0\u2800\u034F";

    TextoVisivel() {
        super(String.class);
    }

    @Override
    public String deserialize(JsonParser json, DeserializationContext contexto) {
        String texto = StringDeserializer.instance.deserialize(json, contexto);
        return texto == null || texto.codePoints().anyMatch(TextoVisivel::aparece) ? texto : "";
    }

    private static boolean aparece(int letra) {
        return !(Character.isWhitespace(letra) || Character.isSpaceChar(letra) || Character.isISOControl(letra) || Character.getType(letra) == Character.FORMAT || VAZIOS.indexOf(letra) >= 0);
    }
}
