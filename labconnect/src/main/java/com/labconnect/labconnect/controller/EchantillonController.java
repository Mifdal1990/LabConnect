
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.DemandeAnalyse;
import com.labconnect.labconnect.entity.Echantillon;
import com.labconnect.labconnect.entity.StatutEchantillon;
import com.labconnect.labconnect.service.EchantillonService;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/echantillons")
public class EchantillonController {

    private final EchantillonService echantillonService;

    public EchantillonController(
            EchantillonService echantillonService
    ) {
        this.echantillonService = echantillonService;
    }

    // =====================================================
    // CONSULTER TOUS LES ECHANTILLONS
    // =====================================================

    @GetMapping
    public ResponseEntity<List<Echantillon>> getTousLesEchantillons(
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.getTousLesEchantillons(session)
        );
    }

    // =====================================================
    // DEMANDES DISPONIBLES POUR LA CREATION D'UN ECHANTILLON
    // =====================================================

    @GetMapping("/demandes-pour-creation")
    public ResponseEntity<List<DemandeAnalyse>> getDemandesPourCreationEchantillon(
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.getDemandesPourCreationEchantillon(session)
        );
    }

    // =====================================================
    // CONSULTER UN ECHANTILLON PAR ID
    // =====================================================

    @GetMapping("/{id}")
    public ResponseEntity<Echantillon> getEchantillonParId(
            @PathVariable String id,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.getEchantillonParId(id, session)
        );
    }

    // =====================================================
    // RECHERCHER PAR CODE QR
    // =====================================================

    @GetMapping("/code/{codeBarreQR}")
    public ResponseEntity<Echantillon> getEchantillonParCodeBarreQR(
            @PathVariable String codeBarreQR,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.getEchantillonParCodeBarreQR(
                        codeBarreQR,
                        session
                )
        );
    }

    // =====================================================
    // ECHANTILLONS D'UNE DEMANDE
    // =====================================================

    @GetMapping("/demande/{demandeId}")
    public ResponseEntity<List<Echantillon>> getEchantillonsParDemande(
            @PathVariable String demandeId,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.getEchantillonsParDemande(
                        demandeId,
                        session
                )
        );
    }

    // =====================================================
    // ECHANTILLONS PAR STATUT
    // =====================================================

    @GetMapping("/statut/{statut}")
    public ResponseEntity<List<Echantillon>> getEchantillonsParStatut(
            @PathVariable StatutEchantillon statut,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.getEchantillonsParStatut(
                        statut,
                        session
                )
        );
    }

    // =====================================================
    // CREER UN ECHANTILLON
    // =====================================================

    @PostMapping
    public ResponseEntity<Echantillon> creerEchantillon(
            @RequestBody Echantillon echantillon,
            HttpSession session
    ) {

        Echantillon nouvelEchantillon =
                echantillonService.creerEchantillon(
                        echantillon,
                        session
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(nouvelEchantillon);
    }

    // =====================================================
    // MODIFIER UN ECHANTILLON
    // =====================================================

    @PutMapping("/{id}")
    public ResponseEntity<Echantillon> modifierEchantillon(
            @PathVariable String id,
            @RequestBody Echantillon echantillon,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.modifierEchantillon(
                        id,
                        echantillon,
                        session
                )
        );
    }

    // =====================================================
    // CHANGER LE STATUT
    // =====================================================

    @PutMapping("/{id}/statut")
    public ResponseEntity<Echantillon> changerStatut(
            @PathVariable String id,
            @RequestParam StatutEchantillon statut,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.changerStatut(
                        id,
                        statut,
                        session
                )
        );
    }

    // =====================================================
    // VALIDER LA CONFORMITE
    // =====================================================

    @PutMapping("/{id}/conforme")
    public ResponseEntity<Echantillon> validerConformite(
            @PathVariable String id,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.validerConformite(
                        id,
                        session
                )
        );
    }

    // =====================================================
    // DECLARER NON CONFORME
    // =====================================================

    @PutMapping("/{id}/non-conforme")
    public ResponseEntity<Echantillon> declarerNonConforme(
            @PathVariable String id,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.declarerNonConforme(
                        id,
                        session
                )
        );
    }

    // =====================================================
    // LIVRER UN ECHANTILLON
    // =====================================================

    @PutMapping("/{id}/livrer")
    public ResponseEntity<Echantillon> livrerEchantillon(
            @PathVariable String id,
            HttpSession session
    ) {

        return ResponseEntity.ok(
                echantillonService.livrerEchantillon(
                        id,
                        session
                )
        );
    }

    // =====================================================
    // SUPPRIMER UN ECHANTILLON
    // =====================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimerEchantillon(
            @PathVariable String id,
            HttpSession session
    ) {

        echantillonService.supprimerEchantillon(
                id,
                session
        );

        return ResponseEntity.noContent().build();
    }
}
