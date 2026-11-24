
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.Infirmier;
import com.labconnect.labconnect.service.InfirmierService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/infirmiers")
@CrossOrigin(origins = "*")
public class InfirmierController {

    private final InfirmierService infirmierService;

    public InfirmierController(InfirmierService infirmierService) {
        this.infirmierService = infirmierService;
    }

    // GET : récupérer tous les infirmiers
    @GetMapping
    public ResponseEntity<List<Infirmier>> getTousLesInfirmiers() {
        return ResponseEntity.ok(
                infirmierService.getTousLesInfirmiers()
        );
    }

    // GET : récupérer un infirmier par son identifiant
    @GetMapping("/{id}")
    public ResponseEntity<Infirmier> getInfirmier(
            @PathVariable String id) {
        return ResponseEntity.ok(
                infirmierService.getInfirmierParId(id)
        );
    }

    // POST : créer un infirmier
    @PostMapping
    public ResponseEntity<Infirmier> creerInfirmier(
            @RequestBody Infirmier infirmier) {
        Infirmier nouvelInfirmier =
                infirmierService.creerInfirmier(infirmier);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(nouvelInfirmier);
    }

    // PUT : modifier un infirmier
    @PutMapping("/{id}")
    public ResponseEntity<Infirmier> modifierInfirmier(
            @PathVariable String id,
            @RequestBody Infirmier infirmier) {
        return ResponseEntity.ok(
                infirmierService.modifierInfirmier(id, infirmier)
        );
    }

    // PUT ou PATCH : activer un infirmier
    @RequestMapping(
            value = "/{id}/activer",
            method = {RequestMethod.PUT, RequestMethod.PATCH}
    )
    public ResponseEntity<Infirmier> activerInfirmier(
            @PathVariable String id) {
        return ResponseEntity.ok(
                infirmierService.activerInfirmier(id)
        );
    }

    // PUT ou PATCH : désactiver un infirmier
    @RequestMapping(
            value = "/{id}/desactiver",
            method = {RequestMethod.PUT, RequestMethod.PATCH}
    )
    public ResponseEntity<Infirmier> desactiverInfirmier(
            @PathVariable String id) {
        return ResponseEntity.ok(
                infirmierService.desactiverInfirmier(id)
        );
    }

    // DELETE : supprimer un infirmier
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimerInfirmier(
            @PathVariable String id) {
        infirmierService.supprimerInfirmier(id);
        return ResponseEntity.noContent().build();
    }
}
