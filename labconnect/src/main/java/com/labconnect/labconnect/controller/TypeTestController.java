package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.TypeTest;
import com.labconnect.labconnect.service.TypeTestService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/types-tests")
@CrossOrigin(origins = "*")
public class TypeTestController {

    private final TypeTestService typeTestService;

    public TypeTestController(
            TypeTestService typeTestService
    ) {
        this.typeTestService = typeTestService;
    }

    /**
     * GET /api/types-tests
     *
     * Récupérer tous les types de tests
     */
    @GetMapping
    public ResponseEntity<List<TypeTest>> getTousLesTypesTests() {

        return ResponseEntity.ok(
                typeTestService.getTousLesTypesTests()
        );
    }

    /**
     * GET /api/types-tests/{id}
     *
     * Récupérer un type de test par ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<TypeTest> getTypeTest(
            @PathVariable String id
    ) {

        return ResponseEntity.ok(
                typeTestService.getTypeTestParId(id)
        );
    }

    /**
     * GET /api/types-tests/code/{code}
     *
     * Récupérer un type de test par code
     */
    @GetMapping("/code/{code}")
    public ResponseEntity<TypeTest> getTypeTestParCode(
            @PathVariable String code
    ) {

        return ResponseEntity.ok(
                typeTestService.getTypeTestParCode(code)
        );
    }

    /**
     * POST /api/types-tests
     *
     * Créer un type de test
     */
    @PostMapping
    public ResponseEntity<TypeTest> creerTypeTest(
            @RequestBody TypeTest typeTest
    ) {

        TypeTest nouveauTypeTest =
                typeTestService.creerTypeTest(
                        typeTest
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(nouveauTypeTest);
    }

    /**
     * PUT /api/types-tests/{id}
     *
     * Modifier un type de test
     */
    @PutMapping("/{id}")
    public ResponseEntity<TypeTest> modifierTypeTest(
            @PathVariable String id,
            @RequestBody TypeTest typeTest
    ) {

        return ResponseEntity.ok(
                typeTestService.modifierTypeTest(
                        id,
                        typeTest
                )
        );
    }

    /**
     * DELETE /api/types-tests/{id}
     *
     * Supprimer un type de test
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimerTypeTest(
            @PathVariable String id
    ) {

        typeTestService.supprimerTypeTest(id);

        return ResponseEntity
                .noContent()
                .build();
    }
}