
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.Medecin;
import com.labconnect.labconnect.service.MedecinService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/medecins")
@CrossOrigin(origins = "*")
public class MedecinController {

    private final MedecinService medecinService;

    public MedecinController(MedecinService medecinService) {
        this.medecinService = medecinService;
    }

    // ============================================================
    // GET /api/medecins
    // Récupérer tous les médecins
    // ============================================================

    @GetMapping
    public ResponseEntity<List<Medecin>> getTousLesMedecins() {
        return ResponseEntity.ok(
                medecinService.getTousLesMedecins()
        );
    }

    // ============================================================
    // GET /api/medecins/{id}
    // Récupérer un médecin par son identifiant
    // ============================================================

    @GetMapping("/{id}")
    public ResponseEntity<Medecin> getMedecin(
            @PathVariable String id) {

        return ResponseEntity.ok(
                medecinService.getMedecinParId(id)
        );
    }

    // ============================================================
    // POST /api/medecins
    // Créer un médecin
    // ============================================================

    @PostMapping
    public ResponseEntity<Medecin> creerMedecin(
            @RequestBody Medecin medecin) {

        Medecin nouveauMedecin =
                medecinService.creerMedecin(medecin);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(nouveauMedecin);
    }

    // ============================================================
    // PUT /api/medecins/{id}
    // Modifier un médecin
    // ============================================================

    @PutMapping("/{id}")
    public ResponseEntity<Medecin> modifierMedecin(
            @PathVariable String id,
            @RequestBody Medecin medecin) {

        return ResponseEntity.ok(
                medecinService.modifierMedecin(id, medecin)
        );
    }

    // ============================================================
    // PUT /api/medecins/{id}/activer
    // Activer un médecin
    // ============================================================

    @PutMapping("/{id}/activer")
    public ResponseEntity<Medecin> activerMedecin(
            @PathVariable String id) {

        return ResponseEntity.ok(
                medecinService.activerMedecin(id)
        );
    }

    // ============================================================
    // PUT /api/medecins/{id}/desactiver
    // Désactiver un médecin
    // ============================================================

    @PutMapping("/{id}/desactiver")
    public ResponseEntity<Medecin> desactiverMedecin(
            @PathVariable String id) {

        return ResponseEntity.ok(
                medecinService.desactiverMedecin(id)
        );
    }

    // ============================================================
    // DELETE /api/medecins/{id}
    // Supprimer un médecin
    // ============================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimerMedecin(
            @PathVariable String id) {

        medecinService.supprimerMedecin(id);

        return ResponseEntity.noContent().build();
    }
}
