
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.ResultatAnalyse;
import com.labconnect.labconnect.service.ResultatAnalyseService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/resultats")
@CrossOrigin(origins = "*")
public class ResultatAnalyseController {

    private final ResultatAnalyseService resultatAnalyseService;

    public ResultatAnalyseController(
            ResultatAnalyseService resultatAnalyseService) {
        this.resultatAnalyseService = resultatAnalyseService;
    }

    private String getUserId(HttpServletRequest request) {
        HttpSession session = request.getSession(false);

        if (session == null) {
            throw new IllegalStateException(
                    "Session expirée. Veuillez vous reconnecter.");
        }

        Object id = session.getAttribute("AUTH_USER_ID");

        if (id == null || id.toString().isBlank()) {
            throw new IllegalStateException(
                    "Utilisateur non authentifié.");
        }

        return id.toString();
    }

    private String getRole(HttpServletRequest request) {
        HttpSession session = request.getSession(false);

        if (session == null) {
            throw new IllegalStateException(
                    "Session expirée. Veuillez vous reconnecter.");
        }

        Object role = session.getAttribute("AUTH_ROLE");

        if (role == null || role.toString().isBlank()) {
            throw new IllegalStateException(
                    "Rôle utilisateur introuvable.");
        }

        return role.toString();
    }

    // GET /api/resultats
    @GetMapping
    public ResponseEntity<?> getTousLesResultats(
            HttpServletRequest request) {
        try {
            return ResponseEntity.ok(
                    resultatAnalyseService.getTousLesResultats(
                            getUserId(request),
                            getRole(request)
                    )
            );
        } catch (SecurityException e) {
            return erreur(HttpStatus.FORBIDDEN, e.getMessage());
        } catch (IllegalStateException e) {
            return erreur(HttpStatus.UNAUTHORIZED, e.getMessage());
        } catch (Exception e) {
            return erreurInterne(e);
        }
    }

    // GET /api/resultats/{id}
    @GetMapping("/{id}")
    public ResponseEntity<?> getResultatParId(
            @PathVariable String id,
            HttpServletRequest request) {
        try {
            return ResponseEntity.ok(
                    resultatAnalyseService.getResultatParId(
                            id,
                            getUserId(request),
                            getRole(request)
                    )
            );
        } catch (SecurityException e) {
            return erreur(HttpStatus.FORBIDDEN, e.getMessage());
        } catch (IllegalStateException e) {
            return erreur(HttpStatus.UNAUTHORIZED, e.getMessage());
        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (Exception e) {
            return erreurInterne(e);
        }
    }

    // GET /api/resultats/demande/{demandeId}
    @GetMapping("/demande/{demandeId}")
    public ResponseEntity<?> getResultatsParDemande(
            @PathVariable String demandeId,
            HttpServletRequest request) {
        try {
            return ResponseEntity.ok(
                    resultatAnalyseService.getResultatsParDemande(
                            demandeId,
                            getUserId(request),
                            getRole(request)
                    )
            );
        } catch (SecurityException e) {
            return erreur(HttpStatus.FORBIDDEN, e.getMessage());
        } catch (IllegalStateException e) {
            return erreur(HttpStatus.UNAUTHORIZED, e.getMessage());
        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return erreurInterne(e);
        }
    }

    // GET /api/resultats/rapport/{rapportId}
    @GetMapping("/rapport/{rapportId}")
    public ResponseEntity<?> getResultatsParRapport(
            @PathVariable String rapportId,
            HttpServletRequest request) {
        try {
            return ResponseEntity.ok(
                    resultatAnalyseService.getResultatsParRapport(
                            rapportId,
                            getUserId(request),
                            getRole(request)
                    )
            );
        } catch (SecurityException e) {
            return erreur(HttpStatus.FORBIDDEN, e.getMessage());
        } catch (IllegalStateException e) {
            return erreur(HttpStatus.UNAUTHORIZED, e.getMessage());
        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return erreurInterne(e);
        }
    }

    // POST /api/resultats
    @PostMapping
    public ResponseEntity<?> creerResultat(
            @RequestBody ResultatAnalyse resultat,
            HttpServletRequest request) {
        try {
            ResultatAnalyse cree =
                    resultatAnalyseService.creerResultat(
                            resultat,
                            getUserId(request),
                            getRole(request)
                    );

            return ResponseEntity.status(HttpStatus.CREATED).body(cree);

        } catch (SecurityException e) {
            return erreur(HttpStatus.FORBIDDEN, e.getMessage());
        } catch (IllegalStateException e) {
            return erreur(HttpStatus.UNAUTHORIZED, e.getMessage());
        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return erreurInterne(e);
        }
    }

    // PUT /api/resultats/{id}
    @PutMapping("/{id}")
    public ResponseEntity<?> modifierResultat(
            @PathVariable String id,
            @RequestBody ResultatAnalyse resultat,
            HttpServletRequest request) {
        try {
            return ResponseEntity.ok(
                    resultatAnalyseService.modifierResultat(
                            id,
                            resultat,
                            getUserId(request),
                            getRole(request)
                    )
            );
        } catch (SecurityException e) {
            return erreur(HttpStatus.FORBIDDEN, e.getMessage());
        } catch (IllegalStateException e) {
            return erreur(HttpStatus.UNAUTHORIZED, e.getMessage());
        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return erreurInterne(e);
        }
    }

    // PUT /api/resultats/{resultatId}/rapport/{rapportId}
    @PutMapping("/{resultatId}/rapport/{rapportId}")
    public ResponseEntity<?> associerAuRapport(
            @PathVariable String resultatId,
            @PathVariable String rapportId,
            HttpServletRequest request) {
        try {
            return ResponseEntity.ok(
                    resultatAnalyseService.associerAuRapport(
                            resultatId,
                            rapportId,
                            getUserId(request),
                            getRole(request)
                    )
            );
        } catch (SecurityException e) {
            return erreur(HttpStatus.FORBIDDEN, e.getMessage());
        } catch (IllegalStateException e) {
            return erreur(HttpStatus.UNAUTHORIZED, e.getMessage());
        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return erreurInterne(e);
        }
    }

    // DELETE /api/resultats/{id}
    @DeleteMapping("/{id}")
    public ResponseEntity<?> supprimerResultat(
            @PathVariable String id,
            HttpServletRequest request) {
        try {
            resultatAnalyseService.supprimerResultat(
                    id,
                    getUserId(request),
                    getRole(request)
            );

            return ResponseEntity.noContent().build();

        } catch (SecurityException e) {
            return erreur(HttpStatus.FORBIDDEN, e.getMessage());
        } catch (IllegalStateException e) {
            return erreur(HttpStatus.UNAUTHORIZED, e.getMessage());
        } catch (IllegalArgumentException e) {
            return erreur(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            return erreurInterne(e);
        }
    }

    private ResponseEntity<Map<String, String>> erreur(
            HttpStatus statut,
            String message) {

        return ResponseEntity.status(statut)
                .body(Map.of(
                        "message",
                        message == null
                                ? "Une erreur est survenue."
                                : message
                ));
    }

    private ResponseEntity<Map<String, String>> erreurInterne(Exception e) {
        e.printStackTrace();

        return erreur(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Une erreur interne est survenue. Consultez la console Spring Boot."
        );
    }
}
