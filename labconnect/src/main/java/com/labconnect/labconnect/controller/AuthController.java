
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.Utilisateur;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger logger =
            LoggerFactory.getLogger(AuthController.class);

    @PersistenceContext
    private EntityManager entityManager;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    /*
     * =========================================================
     * CONNEXION
     * POST /api/auth/login
     * =========================================================
     */
    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(
            @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {

        try {

            // Vérification des données reçues
            if (request == null
                    || request.getId() == null
                    || request.getMotDePasse() == null
                    || request.getId().trim().isEmpty()
                    || request.getMotDePasse().isEmpty()) {

                return reponseErreur(
                        HttpStatus.BAD_REQUEST,
                        "Veuillez saisir votre identifiant et votre mot de passe."
                );
            }

            String id = request.getId().trim();
            String motDePasse = request.getMotDePasse();

            // Recherche de l'utilisateur
            Utilisateur utilisateur =
                    entityManager.find(Utilisateur.class, id);

            if (utilisateur == null) {

                logger.warn(
                        "Tentative de connexion avec un identifiant inconnu : {}",
                        id
                );

                return reponseErreur(
                        HttpStatus.UNAUTHORIZED,
                        "Identifiant ou mot de passe incorrect."
                );
            }

            // Vérification du compte actif
            if (!Boolean.TRUE.equals(utilisateur.getActif())) {

                logger.warn(
                        "Tentative de connexion sur un compte désactivé : {}",
                        id
                );

                return reponseErreur(
                        HttpStatus.FORBIDDEN,
                        "Votre compte est désactivé."
                );
            }

            // Vérification du mot de passe
            String motDePasseStocke =
                    utilisateur.getMotDePasseHash();

            if (!verifierMotDePasse(
                    motDePasse,
                    motDePasseStocke)) {

                logger.warn(
                        "Mot de passe incorrect pour l'utilisateur : {}",
                        id
                );

                return reponseErreur(
                        HttpStatus.UNAUTHORIZED,
                        "Identifiant ou mot de passe incorrect."
                );
            }

            // Vérification du rôle
            if (utilisateur.getRole() == null
                    || utilisateur.getRole().trim().isEmpty()) {

                logger.error(
                        "Aucun rôle défini pour l'utilisateur : {}",
                        id
                );

                return reponseErreur(
                        HttpStatus.FORBIDDEN,
                        "Aucun rôle n'est associé à votre compte."
                );
            }

            String role = utilisateur.getRole()
                    .trim()
                    .toUpperCase(Locale.ROOT);

            /*
             * Renouvellement de la session.
             * Si une session existe déjà, son identifiant est renouvelé.
             */
            HttpSession session = httpRequest.getSession(true);

            try {

                httpRequest.changeSessionId();

            } catch (IllegalStateException e) {

                logger.debug(
                        "Impossible de renouveler l'identifiant de session.",
                        e
                );
            }

            /*
             * ATTRIBUTS ESSENTIELS POUR LES CONTRÔLEURS
             *
             * Ces deux attributs sont utilisés notamment par :
             * - MissionLivraisonController
             * - les contrôleurs infirmiers
             * - les contrôleurs médecins
             * - les contrôleurs laboratoire
             * - les contrôleurs patients
             */
            session.setAttribute(
                    "AUTH_USER_ID",
                    utilisateur.getId()
            );

            session.setAttribute(
                    "AUTH_ROLE",
                    role
            );

            // Préparation du profil utilisateur
            Map<String, Object> profil = new LinkedHashMap<>();

            profil.put("id", utilisateur.getId());
            profil.put("nom", utilisateur.getNom());
            profil.put("prenom", utilisateur.getPrenom());
            profil.put("email", utilisateur.getEmail());
            profil.put("telephone", utilisateur.getTelephone());
            profil.put("role", role);
            profil.put("actif", utilisateur.getActif());

            // Réponse de connexion
            Map<String, Object> resultat = new LinkedHashMap<>();

            resultat.put("message", "Connexion réussie.");
            resultat.put("utilisateur", profil);

            // Conservation de la compatibilité avec l'ancien frontend
            resultat.putAll(profil);

            logger.info(
                    "Connexion réussie : utilisateur={}, rôle={}, session={}",
                    utilisateur.getId(),
                    role,
                    session.getId()
            );

            return ResponseEntity.ok(resultat);

        } catch (Exception e) {

            logger.error(
                    "Erreur pendant la connexion",
                    e
            );

            return reponseErreur(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Une erreur interne est survenue pendant la connexion."
            );
        }
    }

    /*
     * =========================================================
     * VÉRIFICATION DE LA SESSION
     * GET /api/auth/session
     * =========================================================
     */
    @GetMapping("/session")
    public ResponseEntity<Map<String, Object>> verifierSession(
            HttpServletRequest request) {

        Map<String, Object> resultat = new LinkedHashMap<>();

        try {

            // Ne pas créer une nouvelle session pendant la vérification
            HttpSession session = request.getSession(false);

            if (session == null) {

                resultat.put("sessionExiste", false);
                resultat.put("connecte", false);
                resultat.put("message", "Aucune session active.");

                return ResponseEntity
                        .status(HttpStatus.UNAUTHORIZED)
                        .body(resultat);
            }

            Object utilisateurId =
                    session.getAttribute("AUTH_USER_ID");

            Object role =
                    session.getAttribute("AUTH_ROLE");

            boolean connecte =
                    utilisateurId != null
                            && role != null
                            && !utilisateurId.toString().trim().isEmpty()
                            && !role.toString().trim().isEmpty();

            resultat.put("sessionExiste", true);
            resultat.put("connecte", connecte);
            resultat.put("sessionId", session.getId());
            resultat.put("utilisateurId", utilisateurId);
            resultat.put("role", role);

            if (!connecte) {

                resultat.put(
                        "message",
                        "Session présente mais utilisateur non authentifié."
                );

                return ResponseEntity
                        .status(HttpStatus.UNAUTHORIZED)
                        .body(resultat);
            }

            resultat.put("message", "Session valide.");

            return ResponseEntity.ok(resultat);

        } catch (Exception e) {

            logger.error(
                    "Erreur pendant la vérification de la session",
                    e
            );

            resultat.put(
                    "message",
                    "Erreur pendant la vérification de la session."
            );

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(resultat);
        }
    }

    /*
     * =========================================================
     * DÉCONNEXION
     * POST /api/auth/logout
     * =========================================================
     */
    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(
            HttpServletRequest request) {

        Map<String, Object> resultat = new LinkedHashMap<>();

        try {

            HttpSession session = request.getSession(false);

            if (session != null) {

                logger.info(
                        "Déconnexion : utilisateur={}, session={}",
                        session.getAttribute("AUTH_USER_ID"),
                        session.getId()
                );

                // Suppression de la session et de ses attributs
                session.invalidate();
            }

            resultat.put(
                    "message",
                    "Déconnexion réussie."
            );

            return ResponseEntity.ok(resultat);

        } catch (Exception e) {

            logger.error(
                    "Erreur pendant la déconnexion",
                    e
            );

            return reponseErreur(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Erreur pendant la déconnexion."
            );
        }
    }

    /*
     * =========================================================
     * VÉRIFICATION DU MOT DE PASSE
     * BCrypt + compatibilité anciens mots de passe en clair
     * =========================================================
     */
    private boolean verifierMotDePasse(
            String motDePasseSaisi,
            String motDePasseStocke) {

        if (motDePasseSaisi == null
                || motDePasseStocke == null
                || motDePasseStocke.trim().isEmpty()) {

            return false;
        }

        // Vérification BCrypt
        if (motDePasseStocke.startsWith("$2a$")
                || motDePasseStocke.startsWith("$2b$")
                || motDePasseStocke.startsWith("$2y$")) {

            try {

                return passwordEncoder.matches(
                        motDePasseSaisi,
                        motDePasseStocke
                );

            } catch (Exception e) {

                logger.warn(
                        "Format du mot de passe BCrypt invalide."
                );

                return false;
            }
        }

        /*
         * Compatibilité avec les anciens mots de passe
         * stockés en clair.
         *
         * À conserver temporairement si ta base contient
         * encore des mots de passe dans cet ancien format.
         */
        return motDePasseSaisi.equals(motDePasseStocke);
    }

    /*
     * =========================================================
     * FORMAT STANDARD DES ERREURS
     * =========================================================
     */
    private ResponseEntity<Map<String, Object>> reponseErreur(
            HttpStatus statut,
            String message) {

        Map<String, Object> resultat = new LinkedHashMap<>();

        resultat.put("message", message);

        return ResponseEntity
                .status(statut)
                .body(resultat);
    }

    /*
     * =========================================================
     * OBJET DE REQUÊTE DE CONNEXION
     * =========================================================
     */
    public static class LoginRequest {

        private String id;

        private String motDePasse;

        public LoginRequest() {
        }

        public String getId() {
            return id;
        }

        public void setId(String id) {
            this.id = id;
        }

        public String getMotDePasse() {
            return motDePasse;
        }

        public void setMotDePasse(String motDePasse) {
            this.motDePasse = motDePasse;
        }
    }
}
