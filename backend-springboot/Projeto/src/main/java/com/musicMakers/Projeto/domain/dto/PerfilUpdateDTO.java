package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PerfilUpdateDTO {
    @Size(min = 1, max = 255, message = "Informe um nome de até 255 caracteres.")
    private String nome;
    private String username;
    private String whatsapp;
    private String dataNascimento;
    
    @Pattern(regexp = "#[0-9a-fA-F]{6}", message = "Cor inválida.")
    private String corAvatar;
    private String localizacao;
    private String pais;
    private String estado;
    private String regiao;
    private String cidade;
    private String bairro;
    private String funcao;
    private String ministeriosInteresse;
    private String formacaoMusical;
    private String instrumentosPrincipais;
    @Size(max = 3000, message = "Texto muito longo.")
    private String biografia;
    private String linkVideos;
    
    // Novos campos
    private String nivelHabilidade;
    private String tempoExperiencia;
    private String generosMusicais;
    private String influencias;
    private String statusBusca;
    private String disponibilidade;
    private String equipamento;
    private String redesSociais;

    private Boolean publico;
    private Boolean mostraEmail;
    private Boolean mostraWhatsapp;
}
