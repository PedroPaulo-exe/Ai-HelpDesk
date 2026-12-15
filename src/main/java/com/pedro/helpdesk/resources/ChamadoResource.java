package com.pedro.helpdesk.resources;

import com.pedro.helpdesk.Service.ChamadoService;
import com.pedro.helpdesk.classes.Chamado;
import com.pedro.helpdesk.dtos.ChamadoDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping(value = "/chamados")
public class ChamadoResource {

    //localhost:8080/chamados/1

    @Autowired
    private ChamadoService chamadoService;

    @GetMapping(value = "/{id}")
    public ResponseEntity<ChamadoDTO> buscarPorId(@PathVariable Integer id) {
        Chamado chamado = chamadoService.buscarPorId(id);
        return ResponseEntity.ok().body(new ChamadoDTO(chamado));
    }

    @GetMapping
    public ResponseEntity<List<ChamadoDTO>> findAll() {
        List<Chamado> chamados = chamadoService.findAll();
        List<ChamadoDTO> chamadosDTO = chamados.stream().map(obj -> new ChamadoDTO(obj)).collect(Collectors.toList());
        return ResponseEntity.ok().body(chamadosDTO);
    }

    @PostMapping
    public ResponseEntity<ChamadoDTO> salvarChamado(@Valid @RequestBody ChamadoDTO chamadoDTO) {
        Chamado novoChamado = chamadoService.salvarChamado(chamadoDTO);
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(novoChamado.getId()).toUri();
        return ResponseEntity.created(uri).build();
    }

    @PutMapping(value = "/{id}")
    public ResponseEntity<ChamadoDTO> atualizarChamado(@PathVariable Integer id, @Valid @RequestBody ChamadoDTO chamadoDTO) {
        Chamado chamado = chamadoService.atualizarChamado(id, chamadoDTO);
        return ResponseEntity.ok().body(new ChamadoDTO(chamado));
    }
    @DeleteMapping(value = "/{id}")
    public ResponseEntity<ChamadoDTO> deletarChamado(@PathVariable Integer id) {
        chamadoService.deletarChamado(id);
        return ResponseEntity.noContent().build();
    }
}
