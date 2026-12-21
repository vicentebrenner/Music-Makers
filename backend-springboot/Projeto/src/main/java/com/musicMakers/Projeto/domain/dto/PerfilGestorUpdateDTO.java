package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PerfilGestorUpdateDTO {
    @Size(min = 1, max = 255, message = "Informe um nome de até 255 caracteres.")
    private String nome;
    private String username;
    @Pattern(regexp = "#[0-9a-fA-F]{6}", message = "Cor inválida.")
    private String corAvatar;

    private String whatsapp;
    private String estado;
    private String cidade;
    private String nomeProdutora;
    private String tempoExperienciaGestao;
    private String generosMusicais;
    private String bio;
    private String linksProfissionais;
}
