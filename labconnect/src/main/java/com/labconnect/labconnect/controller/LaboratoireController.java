
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.Laboratoire;
import com.labconnect.labconnect.entity.TypeTest;
import com.labconnect.labconnect.service.LaboratoireService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/laboratoires")
@CrossOrigin(origins = "*")
public class LaboratoireController {

    private final LaboratoireService service;

    public LaboratoireController(LaboratoireService service) {
        this.service = service;
    }

    public record LaboratoireAvecTypesRequest(
            Laboratoire laboratoire,
            List<String> typesTestsIds
    ) {}

    @GetMapping
    public ResponseEntity<?> getTousLesLaboratoires() {
        return ResponseEntity.ok(service.getTousLesLaboratoires());
    }

    @GetMapping("/carte")
    public ResponseEntity<?> getLaboratoiresPourCarte() {

        List<Laboratoire> laboratoires =
                service.getTousLesLaboratoires();

        return ResponseEntity.ok(
                laboratoires.stream()
                        .filter(l -> l.getAdresse() != null
                                && !l.getAdresse().isBlank())
                        .toList()
        );
    }

    @GetMapping("/actifs")
    public ResponseEntity<?> getLaboratoiresActifs() {
        return ResponseEntity.ok(service.getLaboratoiresActifs());
    }

    @GetMapping("/{id}/types-tests")
    public ResponseEntity<?> getTypesTestsDuLaboratoire(
            @PathVariable String id) {

        try {
            List<TypeTest> typesTests =
                    service.getTypesTestsDuLaboratoire(id);

            return ResponseEntity.ok(typesTests);

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @PutMapping("/{id}/types-tests")
    public ResponseEntity<?> modifierTypesTests(
            @PathVariable String id,
            @RequestBody List<String> typesTestsIds) {

        try {
            return ResponseEntity.ok(
                    service.modifierTypesTests(id, typesTestsIds)
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getLaboratoire(
            @PathVariable String id) {

        try {
            return ResponseEntity.ok(
                    service.getLaboratoireParId(id)
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @PostMapping
    public ResponseEntity<?> creerLaboratoire(
            @RequestBody Laboratoire laboratoire) {

        try {
            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(service.creerLaboratoire(laboratoire));

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @PostMapping("/avec-types-tests")
    public ResponseEntity<?> creerLaboratoireAvecTypesTests(
            @RequestBody LaboratoireAvecTypesRequest request) {

        try {
            if (request == null || request.laboratoire() == null) {
                return erreur(
                        HttpStatus.BAD_REQUEST,
                        "Les données du laboratoire sont obligatoires."
                );
            }

            Laboratoire laboratoire =
                    service.creerLaboratoireAvecTypesTests(
                            request.laboratoire(),
                            request.typesTestsIds()
                    );

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(laboratoire);

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> modifierLaboratoire(
            @PathVariable String id,
            @RequestBody Laboratoire laboratoire) {

        try {
            return ResponseEntity.ok(
                    service.modifierLaboratoire(id, laboratoire)
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @PutMapping("/{id}/activer")
    public ResponseEntity<?> activerLaboratoire(
            @PathVariable String id) {

        try {
            return ResponseEntity.ok(
                    service.activerLaboratoire(id)
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @PutMapping("/{id}/desactiver")
    public ResponseEntity<?> desactiverLaboratoire(
            @PathVariable String id) {

        try {
            return ResponseEntity.ok(
                    service.desactiverLaboratoire(id)
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> supprimerLaboratoire(
            @PathVariable String id) {

        try {
            service.supprimerLaboratoire(id);
            return ResponseEntity.noContent().build();

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @GetMapping("/{id}/personnels")
    public ResponseEntity<?> getPersonnelsDuLaboratoire(
            @PathVariable String id) {

        try {
            return ResponseEntity.ok(
                    service.getPersonnelsDuLaboratoire(id)
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    @PostMapping("/{laboratoireId}/personnels/{personnelId}")
    public ResponseEntity<?> affecterPersonnel(
            @PathVariable String laboratoireId,
            @PathVariable String personnelId) {

        try {
            return ResponseEntity.ok(
                    service.affecterPersonnel(
                            laboratoireId,
                            personnelId
                    )
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @DeleteMapping("/{laboratoireId}/personnels/{personnelId}")
    public ResponseEntity<?> retirerPersonnel(
            @PathVariable String laboratoireId,
            @PathVariable String personnelId) {

        try {
            return ResponseEntity.ok(
                    service.retirerPersonnel(
                            laboratoireId,
                            personnelId
                    )
            );

        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    private ResponseEntity<Map<String, String>> erreur(
            HttpStatus statut,
            String message) {

        return ResponseEntity
                .status(statut)
                .body(Map.of("message", message));
    }
}
