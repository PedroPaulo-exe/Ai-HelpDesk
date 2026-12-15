package com.pedro.helpdesk.Service;

import com.pedro.helpdesk.classes.Chamado;
import com.pedro.helpdesk.classes.Cliente;
import com.pedro.helpdesk.classes.Tecnico;
import com.pedro.helpdesk.dtos.ChamadoDTO;
import com.pedro.helpdesk.enums.Prioridade;
import com.pedro.helpdesk.enums.Status;
import com.pedro.helpdesk.exception.ObjectNotFoundException;
import com.pedro.helpdesk.repository.ChamadoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class ChamadoService {

    @Autowired
    private ChamadoRepository chamadoRepository;

    @Autowired
    private TecnicoService tecnicoService;

    @Autowired
    private ClienteService clienteService;

    @Autowired
    private IAService iaService;


    public Chamado buscarPorId(Integer id) {
        Optional<Chamado> chamado = chamadoRepository.findById(id);
        return chamado.orElseThrow(() -> new ObjectNotFoundException("Chamado não encontrado: " + id));
    }

    @Transactional
    public void deletarChamado(Integer id) {
        Chamado chamadoLocalizado = buscarPorId(id);
        chamadoRepository.delete(chamadoLocalizado);
    }


    public List<Chamado> findAll() {
        return chamadoRepository.findAll();
    }

    public Chamado salvarChamado(ChamadoDTO chamadoDTO) {
        chamadoDTO.setId(null);
        return chamadoRepository.save(montarChamado(new Chamado(), chamadoDTO));
    }

    public Chamado atualizarChamado(Integer id, ChamadoDTO chamadoDTO) {
        Chamado chamadoLocalizado = buscarPorId(id);
        return chamadoRepository.save(montarChamado(chamadoLocalizado, chamadoDTO));
    }

    private Chamado montarChamado(Chamado chamado, ChamadoDTO chamadoDTO) {
        Tecnico tecnico = tecnicoService.buscarPorId(chamadoDTO.getTecnico());
        Cliente cliente = clienteService.buscarPorId(chamadoDTO.getCliente());

        chamado.setTecnico(tecnico);
        chamado.setCliente(cliente);
        chamado.setPrioridade(Prioridade.toEnum(chamadoDTO.getPrioridade()));
        chamado.setStatus(Status.toEnum(chamadoDTO.getStatus()));
        chamado.setTitulo(chamadoDTO.getTitulo());
        chamado.setObservacao(chamadoDTO.getObservacao());

        if (chamado.getStatus() == Status.ENCERRADO && chamado.getDataFechamento() == null) {
            chamado.setDataFechamento(LocalDate.now());
        } else if (chamado.getStatus() != Status.ENCERRADO) {
            chamado.setDataFechamento(null);
        }
        return chamado;
    }
}
