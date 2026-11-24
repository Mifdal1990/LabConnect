
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.CabinetMedical;
import com.labconnect.labconnect.entity.DemandeAnalyse;
import com.labconnect.labconnect.entity.Infirmier;
import com.labconnect.labconnect.entity.Medecin;
import com.labconnect.labconnect.entity.Utilisateur;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class AccesCabinetService {

    @PersistenceContext
    private EntityManager entityManager;

    // =========================================================
    // UTILISATEUR CONNECTÉ
    // =========================================================

    private Utilisateur obtenirUtilisateurConnecte(HttpSession session) {

        if (session == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vous devez être connecté pour accéder à cette ressource."
            );
        }

        Object idSession = session.getAttribute("AUTH_USER_ID");

        if (idSession == null || idSession.toString().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée. Veuillez vous reconnecter."
            );
        }

        String id = idSession.toString().trim();

        Utilisateur utilisateur = entityManager.find(
                Utilisateur.class,
                id
        );

        if (utilisateur == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Utilisateur de la session introuvable."
            );
        }

        if (!utilisateur.isActif()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Votre compte est désactivé."
            );
        }

        return utilisateur;
    }
// =========================================================
// RÔLE DE L'UTILISATEUR CONNECTÉ
// =========================================================

    public String obtenirRoleUtilisateurConnecte(HttpSession session) {

        Utilisateur utilisateur = obtenirUtilisateurConnecte(session);

        return normaliserRole(utilisateur.getRole());
    }
    // =========================================================
    // NORMALISATION DU RÔLE
    // =========================================================

    private String normaliserRole(String role) {

        if (role == null) {
            return "";
        }

        return role.trim()
                .toUpperCase()
                .replace("ROLE_", "");
    }

    // =========================================================
    // PROFIL MÉDECIN CONNECTÉ
    // =========================================================

    private Medecin obtenirProfilMedecin(Utilisateur utilisateur) {

        if (utilisateur == null || utilisateur.getId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Utilisateur non identifié."
            );
        }

        Medecin medecin = entityManager.find(
                Medecin.class,
                utilisateur.getId().trim()
        );

        if (medecin == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Profil médecin introuvable. Vérifiez l'association entre utilisateurs et médecins."
            );
        }

        return medecin;
    }

    /**
     * Retourne l'identifiant du médecin connecté.
     * Refuse l'accès si le compte n'a pas de profil médecin.
     */
    public String obtenirMedecinIdConnecte(HttpSession session) {

        Utilisateur utilisateur = obtenirUtilisateurConnecte(session);

        if (!"MEDECIN".equals(normaliserRole(utilisateur.getRole()))) {
            return null;
        }

        return obtenirProfilMedecin(utilisateur).getId();
    }

    // =========================================================
    // PROFIL INFIRMIER
    // =========================================================

    private Infirmier obtenirProfilInfirmier(Utilisateur utilisateur) {

        if (utilisateur == null || utilisateur.getId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Utilisateur non identifié."
            );
        }

        Infirmier infirmier = entityManager.find(
                Infirmier.class,
                utilisateur.getId().trim()
        );

        if (infirmier == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Profil infirmier introuvable. Vérifiez l'association entre utilisateurs et infirmiers dans la base de données."
            );
        }

        return infirmier;
    }

    // =========================================================
    // CABINET DE L'INFIRMIER CONNECTÉ
    // =========================================================

    public String obtenirCabinetIdInfirmier(HttpSession session) {

        Utilisateur utilisateur = obtenirUtilisateurConnecte(session);

        String role = normaliserRole(utilisateur.getRole());

        if ("ADMIN".equals(role)) {
            return null;
        }

        if (!"INFIRMIER".equals(role)) {
            return null;
        }

        Infirmier infirmier = obtenirProfilInfirmier(utilisateur);

        CabinetMedical cabinet = infirmier.getCabinetMedical();

        if (cabinet == null
                || cabinet.getId() == null
                || cabinet.getId().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Aucun cabinet médical n'est associé à votre compte infirmier."
            );
        }

        return cabinet.getId();
    }

    // =========================================================
    // VÉRIFICATION DE L'ACCÈS À UNE DEMANDE
    // =========================================================

    public void verifierAccesDemande(
            DemandeAnalyse demande,
            HttpSession session
    ) {

        if (demande == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Demande d'analyse introuvable."
            );
        }

        Utilisateur utilisateur = obtenirUtilisateurConnecte(session);
        String role = normaliserRole(utilisateur.getRole());

        // Administrateur : accès global.
        if ("ADMIN".equals(role)) {
            return;
        }

        // Médecin : accès uniquement à ses propres demandes.
        if ("MEDECIN".equals(role)) {

            String medecinId = obtenirProfilMedecin(utilisateur).getId();

            if (demande.getMedecin() == null
                    || demande.getMedecin().getId() == null
                    || !medecinId.equals(demande.getMedecin().getId())) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Accès refusé : cette demande ne vous appartient pas."
                );
            }

            return;
        }

        // Infirmier : accès limité à son cabinet.
        if ("INFIRMIER".equals(role)) {

            Infirmier infirmier = obtenirProfilInfirmier(utilisateur);
            CabinetMedical cabinet = infirmier.getCabinetMedical();

            if (cabinet == null || cabinet.getId() == null) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Aucun cabinet médical n'est associé à votre compte."
                );
            }

            Medecin medecin = demande.getMedecin();

            if (medecin == null
                    || medecin.getCabinetMedical() == null
                    || medecin.getCabinetMedical().getId() == null
                    || !cabinet.getId().equals(
                    medecin.getCabinetMedical().getId()
            )) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Accès refusé : cette demande appartient à un autre cabinet médical."
                );
            }
        }

        // Les autres rôles conservent le comportement existant.
    }

    // =========================================================
    // VÉRIFICATION DU MÉDECIN ASSOCIÉ À UNE DEMANDE
    // =========================================================

    public void verifierCabinetMedecin(
            Medecin medecin,
            HttpSession session
    ) {

        if (medecin == null || medecin.getId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le médecin est obligatoire."
            );
        }

        Utilisateur utilisateur = obtenirUtilisateurConnecte(session);
        String role = normaliserRole(utilisateur.getRole());

        // Administrateur : choix libre du médecin.
        if ("ADMIN".equals(role)) {
            return;
        }

        // Médecin : ne peut utiliser que son propre profil.
        if ("MEDECIN".equals(role)) {

            String medecinConnecteId =
                    obtenirProfilMedecin(utilisateur).getId();

            if (!medecinConnecteId.equals(medecin.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Vous ne pouvez créer ou modifier une demande que pour votre propre profil médecin."
                );
            }

            return;
        }

        // Infirmier : médecin obligatoirement rattaché à son cabinet.
        if ("INFIRMIER".equals(role)) {

            Infirmier infirmier = obtenirProfilInfirmier(utilisateur);
            CabinetMedical cabinet = infirmier.getCabinetMedical();

            if (cabinet == null || cabinet.getId() == null) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Aucun cabinet médical n'est associé à votre compte infirmier."
                );
            }

            if (medecin.getCabinetMedical() == null
                    || medecin.getCabinetMedical().getId() == null
                    || !cabinet.getId().equals(
                    medecin.getCabinetMedical().getId()
            )) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Vous ne pouvez pas utiliser un médecin appartenant à un autre cabinet."
                );
            }
        }
    }
}
