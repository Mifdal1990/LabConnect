
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.RapportAnalyse;
import com.labconnect.labconnect.entity.StatutRapport;
import com.labconnect.labconnect.service.RapportAnalyseService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rapports")
@CrossOrigin(origins = "*")
public class RapportAnalyseController {

    private final RapportAnalyseService rapportAnalyseService;

    public RapportAnalyseController(
            RapportAnalyseService rapportAnalyseService) {
        this.rapportAnalyseService = rapportAnalyseService;
    }

    @GetMapping
    public ResponseEntity<List<RapportAnalyse>> getTousLesRapports() {
        return ResponseEntity.ok(
                rapportAnalyseService.getTousLesRapports());
    }

    @GetMapping("/{id}")
    public ResponseEntity<RapportAnalyse> getRapportParId(
            @PathVariable String id) {
        return ResponseEntity.ok(
                rapportAnalyseService.getRapportParId(id));
    }

    @GetMapping("/demande/{demandeId}")
    public ResponseEntity<RapportAnalyse> getRapportParDemande(
            @PathVariable String demandeId) {
        return ResponseEntity.ok(
                rapportAnalyseService.getRapportParDemande(demandeId));
    }

    // Rapports validés du médecin avec les résultats de chaque test.
    @GetMapping("/medecin/{medecinId}")
    public ResponseEntity<List<Map<String, Object>>> getRapportsDuMedecin(
            @PathVariable String medecinId) {

        return ResponseEntity.ok(
                rapportAnalyseService.getRapportsDuMedecin(medecinId));
    }

    @PostMapping
    public ResponseEntity<RapportAnalyse> creerRapport(
            @RequestBody RapportAnalyse rapport) {

        RapportAnalyse nouveau =
                rapportAnalyseService.creerRapport(rapport);

        return ResponseEntity.status(HttpStatus.CREATED).body(nouveau);
    }

    @PutMapping("/{id}")
    public ResponseEntity<RapportAnalyse> modifierRapport(
            @PathVariable String id,
            @RequestBody RapportAnalyse rapport) {

        return ResponseEntity.ok(
                rapportAnalyseService.modifierRapport(id, rapport));
    }

    @PatchMapping("/{id}/statut")
    public ResponseEntity<RapportAnalyse> changerStatut(
            @PathVariable String id,
            @RequestBody Map<String, String> corps) {

        String valeur = corps.get("statut");

        if (valeur == null || valeur.isBlank()) {
            throw new IllegalArgumentException(
                    "Le statut est obligatoire.");
        }

        StatutRapport statut =
                StatutRapport.valueOf(valeur.trim().toUpperCase());

        return ResponseEntity.ok(
                rapportAnalyseService.changerStatut(id, statut));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimerRapport(
            @PathVariable String id) {

        rapportAnalyseService.supprimerRapport(id);
        return ResponseEntity.noContent().build();
    }
}
