package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.Patient;
import com.labconnect.labconnect.service.PatientService;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/patients")
@CrossOrigin(origins = "*")
public class PatientController {

    private final PatientService patientService;

    public PatientController(PatientService patientService) {
        this.patientService = patientService;
    }

    @GetMapping
    public ResponseEntity<List<Patient>> getTousLesPatients(
            @RequestParam(required = false) String cabinetId
    ) {
        if (cabinetId != null && !cabinetId.isBlank()) {
            return ResponseEntity.ok(patientService.getPatientsParCabinet(cabinetId));
        }
        return ResponseEntity.ok(patientService.getTousLesPatients());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPatient(@PathVariable String id) {
        try {
            return ResponseEntity.ok(patientService.getPatientParId(id));
        } catch (EntityNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<?> ajouterPatient(@RequestBody Patient patient) {
        try {
            Patient cree = patientService.ajouterPatient(patient);
            return ResponseEntity.status(HttpStatus.CREATED).body(cree);
        } catch (EntityNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "message",
                            "Ajout impossible : une contrainte de la base de données est violée."
                    ));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> modifierPatient(
            @PathVariable String id,
            @RequestBody Patient patient
    ) {
        try {
            Patient modifie = patientService.modifierPatient(id, patient);
            return ResponseEntity.ok(modifie);
        } catch (EntityNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "message",
                            "Modification impossible : une contrainte de la base de données est violée."
                    ));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> supprimerPatient(@PathVariable String id) {
        try {
            patientService.supprimerPatient(id);
            return ResponseEntity.noContent().build();
        } catch (EntityNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "message",
                            "Suppression impossible : ce patient est associé à d'autres données."
                    ));
        }
    }
}