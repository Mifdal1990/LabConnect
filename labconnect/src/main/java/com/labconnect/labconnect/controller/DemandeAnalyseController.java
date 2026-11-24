
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.DemandeAnalyse;
import com.labconnect.labconnect.entity.StatutDemande;
import com.labconnect.labconnect.service.DemandeAnalyseService;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/demandes")
@CrossOrigin(origins = "*")
public class DemandeAnalyseController {

    private final DemandeAnalyseService demandeAnalyseService;

    public DemandeAnalyseController(
            DemandeAnalyseService demandeAnalyseService
    ) {
        this.demandeAnalyseService = demandeAnalyseService;
    }

    // =========================================================
    // RÉCUPÉRER TOUTES LES DEMANDES
    // =========================================================

    @GetMapping
    public ResponseEntity<List<DemandeAnalyse>> getToutesLesDemandes(
            HttpSession session
    ) {
        return ResponseEntity.ok(
                demandeAnalyseService.getToutesLesDemandes(session)
        );
    }

    // =========================================================
    // RÉCUPÉRER UNE DEMANDE PAR IDENTIFIANT
    // =========================================================

    @GetMapping("/{id}")
    public ResponseEntity<DemandeAnalyse> getDemandeParId(
            @PathVariable String id,
            HttpSession session
    ) {
        return ResponseEntity.ok(
                demandeAnalyseService.getDemandeParId(id, session)
        );
    }

    // =========================================================
    // RÉCUPÉRER UNE DEMANDE PAR RÉFÉRENCE
    // =========================================================

    @GetMapping("/reference/{reference}")
    public ResponseEntity<DemandeAnalyse> getDemandeParReference(
            @PathVariable String reference,
            HttpSession session
    ) {
        return ResponseEntity.ok(
                demandeAnalyseService.getDemandeParReference(
                        reference,
                        session
                )
        );
    }

    // =========================================================
    // CRÉER UNE DEMANDE
    // =========================================================

    @PostMapping
    public ResponseEntity<DemandeAnalyse> creerDemande(
            @RequestBody DemandeAnalyse demande,
            HttpSession session
    ) {

        /*
         * Le corps JSON doit notamment contenir :
         *
         * {
         *   "patient": { "id": "PAT-001" },
         *   "medecin": { "id": "MED-001" },
         *   "laboratoire": { "id": "LAB-001" },
         *   "tests": [
         *     { "id": "TEST-001" }
         *   ],
         *   "remarques": "..."
         * }
         *
         * Le service vérifie que les tests sont proposés
         * par le laboratoire sélectionné.
         */

        DemandeAnalyse nouvelleDemande =
                demandeAnalyseService.creerDemande(
                        demande,
                        session
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(nouvelleDemande);
    }

    // =========================================================
    // MODIFIER UNE DEMANDE
    // =========================================================

    @PutMapping("/{id}")
    public ResponseEntity<DemandeAnalyse> modifierDemande(
            @PathVariable String id,
            @RequestBody DemandeAnalyse demande,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                demandeAnalyseService.modifierDemande(
                        id,
                        demande,
                        session
                )
        );
    }

    // =========================================================
    // AJOUTER UN TEST À UNE DEMANDE
    // =========================================================

    @PostMapping("/{id}/tests/{testId}")
    public ResponseEntity<DemandeAnalyse> ajouterTest(
            @PathVariable String id,
            @PathVariable String testId,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                demandeAnalyseService.ajouterTest(
                        id,
                        testId,
                        session
                )
        );
    }

    // =========================================================
    // CHANGER LE STATUT D'UNE DEMANDE
    // =========================================================

    @PutMapping("/{id}/statut")
    public ResponseEntity<DemandeAnalyse> changerStatut(
            @PathVariable String id,
            @RequestParam StatutDemande statut,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                demandeAnalyseService.changerStatut(
                        id,
                        statut,
                        session
                )
        );
    }

    // =========================================================
    // SUPPRIMER UNE DEMANDE
    // =========================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimerDemande(
            @PathVariable String id,
            HttpSession session
    ) {

        demandeAnalyseService.supprimerDemande(id, session);

        return ResponseEntity.noContent().build();
    }
}
