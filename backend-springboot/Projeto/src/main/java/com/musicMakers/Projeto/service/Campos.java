package com.musicMakers.Projeto.service;

import java.util.function.Consumer;

final class Campos {

    private Campos() {
    }

    static <T> void seInformado(T valor, Consumer<T> campo) {
        if (valor != null) campo.accept(valor);
    }
}
