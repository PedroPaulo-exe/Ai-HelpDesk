package com.pedro.helpdesk.classes;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.pedro.helpdesk.dtos.ClienteDTO;
import com.pedro.helpdesk.enums.Perfil;
import jakarta.persistence.Entity;
import jakarta.persistence.OneToMany;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Entity
public class Cliente extends Pessoa{

     private static final long serialVersionUID = 1L;
     @JsonIgnore
    @OneToMany(mappedBy = "cliente")
    private List<Chamado> Chamado = new ArrayList<>();

    public List<Chamado> getChamado() {
        return Chamado;
    }

    public void setChamado(List<Chamado> chamado) {
        Chamado = chamado;
    }


    public Cliente(){
        super();
        addPerfil(Perfil.CLIENTE);
    }

    public Cliente(ClienteDTO obj){
        super();
        this.id = obj.getId();
        this.nome = obj.getNome();
        this.cpf = obj.getCpf();
        this.email = obj.getEmail();
        this.senha = obj.getSenha();
        this.perfis = obj.getPerfis().stream().map(x -> x.getCodigo()).collect(Collectors.toSet());
        this.dataCriacao = obj.getDataCriacao();
    }

    public Cliente(Integer id, String nome, String cpf, String email, String senha) {
        super(id, nome, cpf, email, senha);
        addPerfil(Perfil.CLIENTE);
    }
}
