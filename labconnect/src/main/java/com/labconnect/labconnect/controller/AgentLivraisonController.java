
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.AgentLivraison;
import com.labconnect.labconnect.service.AgentLivraisonService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/agents-livraison")
@CrossOrigin(origins = "*")
public class AgentLivraisonController {

    private final AgentLivraisonService service;

    public AgentLivraisonController(
            AgentLivraisonService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<AgentLivraison>> getTousLesAgents() {
        return ResponseEntity.ok(
                service.getTousLesAgents()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<AgentLivraison> getAgent(
            @PathVariable String id) {
        return ResponseEntity.ok(
                service.getAgentParId(id)
        );
    }

    @PostMapping
    public ResponseEntity<AgentLivraison> creerAgent(
            @RequestBody AgentLivraison agent) {
        AgentLivraison nouveau = service.creerAgent(agent);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(nouveau);
    }

    @PutMapping("/{id}")
    public ResponseEntity<AgentLivraison> modifierAgent(
            @PathVariable String id,
            @RequestBody AgentLivraison agent) {
        return ResponseEntity.ok(
                service.modifierAgent(id, agent)
        );
    }

    @PutMapping("/{id}/activer")
    public ResponseEntity<AgentLivraison> activerAgent(
            @PathVariable String id) {
        return ResponseEntity.ok(
                service.activerAgent(id)
        );
    }

    @PutMapping("/{id}/desactiver")
    public ResponseEntity<AgentLivraison> desactiverAgent(
            @PathVariable String id) {
        return ResponseEntity.ok(
                service.desactiverAgent(id)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimerAgent(
            @PathVariable String id) {
        service.supprimerAgent(id);
        return ResponseEntity.noContent().build();
    }
}
