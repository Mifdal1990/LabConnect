
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.Laboratoire;
import com.labconnect.labconnect.entity.PersonnelLaboratoire;
import com.labconnect.labconnect.service.PersonnelLaboratoireService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/personnels-laboratoire")
@CrossOrigin(origins = "*")
public class PersonnelLaboratoireController {

    private final PersonnelLaboratoireService service;

    public PersonnelLaboratoireController(
            PersonnelLaboratoireService service
    ) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<PersonnelLaboratoire>>
    getTousLesPersonnelsLaboratoire() {
        return ResponseEntity.ok(
                service.getTousLesPersonnelsLaboratoire()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPersonnelLaboratoire(
            @PathVariable String id
    ) {
        try {
            return ResponseEntity.ok(
                    service.getPersonnelLaboratoireParId(id)
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @PostMapping
    public ResponseEntity<?> creerPersonnelLaboratoire(
            @RequestBody PersonnelLaboratoire personnel
    ) {
        try {
            PersonnelLaboratoire nouveau =
                    service.creerPersonnelLaboratoire(personnel);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(nouveau);

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> modifierPersonnelLaboratoire(
            @PathVariable String id,
            @RequestBody PersonnelLaboratoire personnel
    ) {
        try {
            PersonnelLaboratoire modifie =
                    service.modifierPersonnelLaboratoire(id, personnel);

            return ResponseEntity.ok(modifie);

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @PutMapping("/{id}/activer")
    public ResponseEntity<?> activerPersonnelLaboratoire(
            @PathVariable String id
    ) {
        try {
            return ResponseEntity.ok(
                    service.activerPersonnelLaboratoire(id)
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @PutMapping("/{id}/desactiver")
    public ResponseEntity<?> desactiverPersonnelLaboratoire(
            @PathVariable String id
    ) {
        try {
            return ResponseEntity.ok(
                    service.desactiverPersonnelLaboratoire(id)
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> supprimerPersonnelLaboratoire(
            @PathVariable String id
    ) {
        try {
            service.supprimerPersonnelLaboratoire(id);
            return ResponseEntity.noContent().build();

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @GetMapping("/{id}/laboratoires")
    public ResponseEntity<?> getLaboratoiresDuPersonnel(
            @PathVariable String id
    ) {
        try {
            Set<Laboratoire> laboratoires =
                    service.getLaboratoiresDuPersonnel(id);

            return ResponseEntity.ok(laboratoires);

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @GetMapping("/{id}/laboratoires/{laboratoireId}/verifier")
    public ResponseEntity<?> verifierAffectation(
            @PathVariable String id,
            @PathVariable String laboratoireId
    ) {
        try {
            boolean affecte =
                    service.estAffecteAuLaboratoire(id, laboratoireId);

            return ResponseEntity.ok(
                    Map.of("affecte", affecte)
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    private ResponseEntity<Map<String, String>> erreur(
            HttpStatus statut,
            String message
    ) {
        return ResponseEntity
                .status(statut)
                .body(Map.of("message", message));
    }
}
