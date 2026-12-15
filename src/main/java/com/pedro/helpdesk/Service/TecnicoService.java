package com.pedro.helpdesk.Service;

import com.pedro.helpdesk.classes.Pessoa;
import com.pedro.helpdesk.classes.Tecnico;
import com.pedro.helpdesk.dtos.TecnicoDTO;
import com.pedro.helpdesk.exception.DataIntegrityViolationException;
import com.pedro.helpdesk.exception.ObjectNotFoundException;
import com.pedro.helpdesk.repository.PessoaRepository;
import com.pedro.helpdesk.repository.TecnicoRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class TecnicoService {

    @Autowired
    private TecnicoRepository tecnicoRepository;

    @Autowired
    private PessoaRepository pessoaRepository;

    @Autowired
    private BCryptPasswordEncoder encoder;

    @Transactional(readOnly = true)
    public Tecnico buscarPorId(Integer id) {

        Optional<Tecnico> tecnico = tecnicoRepository.findById(id);
        return tecnico.orElseThrow(() -> new ObjectNotFoundException("Técnico não encontrado: " + id));
    }
    @Transactional(readOnly = true)
    public List<Tecnico> findAll(){
        return tecnicoRepository.findAll();
    }

    @Transactional
    public Tecnico salvarTecnico(TecnicoDTO tecnicoDTO){
        tecnicoDTO.setId(null);
        tecnicoDTO.setDataCriacao(LocalDate.now());
        tecnicoDTO.setNome(tecnicoDTO.getNome().trim());
        if (tecnicoDTO.getSenha() == null || tecnicoDTO.getSenha().isBlank()) {
            throw new DataIntegrityViolationException("Senha é obrigatória no cadastro");
        }
        isCpfEmailExiste(tecnicoDTO);
        tecnicoDTO.setSenha(encoder.encode(tecnicoDTO.getSenha()));
        Tecnico novoTecnico = new Tecnico(tecnicoDTO);
        return tecnicoRepository.save(novoTecnico);
    }

    @Transactional
    public Tecnico atualizarTecnico(Integer id, @Valid TecnicoDTO tecnicoDTO){
        tecnicoDTO.setId(id);
        Tecnico tecnicoLocalizado = buscarPorId(id);
        isCpfEmailExiste(tecnicoDTO);

        tecnicoLocalizado.setNome(tecnicoDTO.getNome().trim());
        tecnicoLocalizado.setCpf(tecnicoDTO.getCpf());
        tecnicoLocalizado.setEmail(tecnicoDTO.getEmail());

        if (tecnicoDTO.getSenha() != null && !tecnicoDTO.getSenha().isBlank()) {
            tecnicoLocalizado.setSenha(encoder.encode(tecnicoDTO.getSenha()));
        }
        return tecnicoRepository.save(tecnicoLocalizado);
    }
    private void isCpfEmailExiste (TecnicoDTO tecnicoDTO){
        Optional<Pessoa> registroCadastrado = pessoaRepository.findByCpf(tecnicoDTO.getCpf());
        if(registroCadastrado.isPresent() && !registroCadastrado.get().getId().equals(tecnicoDTO.getId())){
            throw new DataIntegrityViolationException("CPF já cadastrado no sistema");
        }

        registroCadastrado = pessoaRepository.findByEmail(tecnicoDTO.getEmail());
        if(registroCadastrado.isPresent() && !registroCadastrado.get().getId().equals(tecnicoDTO.getId())){
            throw new DataIntegrityViolationException("Email já cadastrado no sistema");
        }
    }
    @Transactional
    public void deletarTecnico(Integer id){
        Tecnico tecnicoLocalizado = buscarPorId(id);
        if ( tecnicoLocalizado.getChamado().size() > 0){
            throw new DataIntegrityViolationException("Tecnico possui chamados relacionados, não podendo ser excluido");
        }
        tecnicoRepository.deleteById(id);
    }

}
