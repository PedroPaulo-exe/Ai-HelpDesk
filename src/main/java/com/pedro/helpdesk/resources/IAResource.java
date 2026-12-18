package com.pedro.helpdesk.resources;

import com.pedro.helpdesk.Service.IAService;
import com.pedro.helpdesk.dtos.SugestaoIADTO;
import com.pedro.helpdesk.dtos.TriagemDTO;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping(value = "/ia")
public class IAResource {

    //localhost:8080/ia/status

    @Autowired
    private IAService iaService;

    @GetMapping(value = "/status")
    public ResponseEntity<Map<String, Object>> status() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("geminiAtivo", iaService.isGeminiAtivo());
        status.put("modelo", iaService.getModelo());
        return ResponseEntity.ok().body(status);
    }

    @PostMapping(value = "/sugestao")
    public ResponseEntity<SugestaoIADTO> sugerirPrioridade(@Valid @RequestBody TriagemDTO triagemDTO) {
        SugestaoIADTO sugestao = iaService.sugerirPrioridade(triagemDTO.getTitulo(), triagemDTO.getObservacao());
        return ResponseEntity.ok().body(sugestao);
    }
}
