package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.CabinetMedical;
import com.labconnect.labconnect.service.CabinetMedicalService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cabinets-medicaux")
@CrossOrigin(origins = "*")
public class CabinetMedicalController {

    private final CabinetMedicalService service;

    public CabinetMedicalController(CabinetMedicalService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<CabinetMedical>> obtenirTous() {
        return ResponseEntity.ok(service.obtenirTous());
    }

    // CABINETS POUR LA CARTE
    @GetMapping("/carte")
    public ResponseEntity<List<Map<String, Object>>> obtenirPourCarte() {

        List<Map<String, Object>> resultat = new ArrayList<>();

        for (CabinetMedical cabinet : service.obtenirTous()) {

            Map<String, Object> element = new LinkedHashMap<>();

            element.put("id", cabinet.getId());
            element.put("type", "CABINET");
            element.put("nom", cabinet.getNom());
            element.put("adresse", cabinet.getAdresse());
            element.put("ville", cabinet.getVille());
            element.put("telephone", cabinet.getTelephone());
            element.put("localisation", cabinet.getLocalisation());
            element.put("latitude", cabinet.getLatitude());
            element.put("longitude", cabinet.getLongitude());

            resultat.add(element);
        }

        return ResponseEntity.ok(resultat);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> obtenirParId(@PathVariable String id) {
        try {
            return ResponseEntity.ok(service.obtenirParId(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/{id}/details")
    public ResponseEntity<?> obtenirDetails(@PathVariable String id) {
        try {
            return ResponseEntity.ok(service.obtenirDetails(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<?> creer(@RequestBody CabinetMedical cabinet) {
        try {
            CabinetMedical cree = service.creer(cabinet);

            return ResponseEntity.status(HttpStatus.CREATED).body(cree);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                            "message",
                            "Erreur lors de la création du cabinet médical."
                    ));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> modifier(
            @PathVariable String id,
            @RequestBody CabinetMedical cabinet) {

        try {
            return ResponseEntity.ok(service.modifier(id, cabinet));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                            "message",
                            "Erreur lors de la modification du cabinet médical."
                    ));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> supprimer(@PathVariable String id) {

        try {
            service.supprimer(id);
            return ResponseEntity.noContent().build();

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));

        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", e.getMessage()));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                            "message",
                            "Erreur lors de la suppression du cabinet médical."
                    ));
        }
    }
}