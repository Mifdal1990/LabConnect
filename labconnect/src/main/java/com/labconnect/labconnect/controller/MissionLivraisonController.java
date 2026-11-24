package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.AgentLivraison;
import com.labconnect.labconnect.entity.Echantillon;
import com.labconnect.labconnect.entity.MissionLivraison;
import com.labconnect.labconnect.entity.PersonnelLaboratoire;
import com.labconnect.labconnect.entity.StatutMissionLivraison;

import com.labconnect.labconnect.repository.MissionLivraisonRepository;
import com.labconnect.labconnect.repository.PersonnelLaboratoireRepository;

import com.labconnect.labconnect.service.MissionLivraisonService;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/missions-livraison")
public class MissionLivraisonController {

    private static final String AUTH_USER_ID = "AUTH_USER_ID";
    private static final String AUTH_ROLE = "AUTH_ROLE";

    private final MissionLivraisonService missionService;
    private final MissionLivraisonRepository missionRepository;
    private final PersonnelLaboratoireRepository personnelRepository;

    public MissionLivraisonController(
            MissionLivraisonService missionService,
            MissionLivraisonRepository missionRepository,
            PersonnelLaboratoireRepository personnelRepository) {

        this.missionService = missionService;
        this.missionRepository = missionRepository;
        this.personnelRepository = personnelRepository;
    }

    // =========================================================
    // AUTHENTIFICATION ET RÔLES
    // =========================================================

    private String getUtilisateurId(HttpSession session) {

        if (session == null) {
            return null;
        }

        Object id = session.getAttribute(AUTH_USER_ID);

        return id == null ? null : id.toString().trim();
    }

    /**
     * Normalisation des rôles :
     * - ROLE_ADMIN             -> ADMIN
     * - ROLE_AGENT_LIVRAISON   -> AGENT_LIVRAISON
     * - PERSONNEL_LABO         -> PERSONNEL_LABORATOIRE
     * - ROLE_PERSONNEL_LABO    -> PERSONNEL_LABORATOIRE
     */
    private String getRole(HttpSession session) {

        if (session == null) {
            return null;
        }

        Object role = session.getAttribute(AUTH_ROLE);

        if (role == null) {
            return null;
        }

        String valeur = role.toString()
                .trim()
                .toUpperCase(Locale.ROOT);

        if (valeur.startsWith("ROLE_")) {
            valeur = valeur.substring(5);
        }

        if ("PERSONNEL_LABO".equals(valeur)) {
            return "PERSONNEL_LABORATOIRE";
        }

        return valeur;
    }

    private boolean estConnecte(HttpSession session) {

        return getUtilisateurId(session) != null
                && !getUtilisateurId(session).isBlank()
                && getRole(session) != null
                && !getRole(session).isBlank();
    }

    private boolean estAdmin(HttpSession session) {
        return "ADMIN".equals(getRole(session));
    }

    private boolean estAgent(HttpSession session) {
        return "AGENT_LIVRAISON".equals(getRole(session));
    }

    private boolean estPersonnelLaboratoire(HttpSession session) {
        return "PERSONNEL_LABORATOIRE".equals(getRole(session));
    }

    private boolean peutGererMissions(HttpSession session) {

        return estConnecte(session)
                && (estAdmin(session) || estAgent(session));
    }

    private ResponseEntity<?> erreur(
            HttpStatus statut,
            String message) {

        return ResponseEntity.status(statut).body(message);
    }

    // =========================================================
    // LABORATOIRES AFFECTÉS AU PERSONNEL CONNECTÉ
    // =========================================================

    @Transactional(readOnly = true)
    private Set<String> getLaboratoireIdsPersonnel(HttpSession session) {

        String personnelId = getUtilisateurId(session);

        if (personnelId == null || personnelId.isBlank()) {
            return Set.of();
        }

        PersonnelLaboratoire personnel = personnelRepository
                .findById(personnelId)
                .orElse(null);

        if (personnel == null || personnel.getLaboratoires() == null) {
            return Set.of();
        }

        return personnel.getLaboratoires()
                .stream()
                .filter(laboratoire ->
                        laboratoire != null
                                && laboratoire.getId() != null
                )
                .map(laboratoire -> laboratoire.getId())
                .collect(Collectors.toSet());
    }

    // =========================================================
    // VÉRIFIER L'APPARTENANCE D'UNE MISSION À UN AGENT
    // =========================================================

    private boolean missionAutorisee(
            MissionLivraison mission,
            HttpSession session) {

        if (mission == null || !estConnecte(session)) {
            return false;
        }

        if (estAdmin(session)) {
            return true;
        }

        if (!estAgent(session)) {
            return false;
        }

        if (mission.getAgentLivraison() == null
                || mission.getAgentLivraison().getId() == null) {
            return false;
        }

        return getUtilisateurId(session).equals(
                mission.getAgentLivraison().getId()
        );
    }

    // =========================================================
    // VÉRIFIER L'ACCÈS EN CONSULTATION
    // =========================================================

    private boolean missionAccessibleEnConsultation(
            String missionId,
            MissionLivraison mission,
            HttpSession session) {

        if (!estConnecte(session) || mission == null) {
            return false;
        }

        if (estAdmin(session)) {
            return true;
        }

        if (estAgent(session)) {
            return missionAutorisee(mission, session);
        }

        if (estPersonnelLaboratoire(session)) {

            Set<String> laboratoireIds =
                    getLaboratoireIdsPersonnel(session);

            if (laboratoireIds.isEmpty()) {
                return false;
            }

            return missionRepository
                    .existsByIdAndEchantillons_Demande_Laboratoire_IdIn(
                            missionId,
                            laboratoireIds
                    );
        }

        return false;
    }

    // =========================================================
    // CONTRÔLE D'ACCÈS POUR LES OPÉRATIONS DE MODIFICATION
    // ADMIN ET AGENT UNIQUEMENT
    // =========================================================

    private ResponseEntity<?> verifierAccesMission(
            String missionId,
            HttpSession session) {

        if (!estConnecte(session)) {
            return erreur(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée ou utilisateur non connecté."
            );
        }

        if (!estAdmin(session) && !estAgent(session)) {
            return erreur(
                    HttpStatus.FORBIDDEN,
                    "Votre rôle ne permet pas de modifier les missions."
            );
        }

        MissionLivraison mission =
                missionService.getMissionParId(missionId);

        if (mission == null) {
            return erreur(
                    HttpStatus.NOT_FOUND,
                    "Mission introuvable."
            );
        }

        if (!missionAutorisee(mission, session)) {
            return erreur(
                    HttpStatus.FORBIDDEN,
                    "Vous n'êtes pas autorisé à accéder à cette mission."
            );
        }

        return null;
    }

    // =========================================================
    // CONTRÔLE D'ACCÈS POUR LA CONFIRMATION DE LIVRAISON
    // ADMIN, AGENT (SA MISSION) ET PERSONNEL LABO (SON LABO)
    // =========================================================

    private ResponseEntity<?> verifierAccesLivraisonEchantillon(
            String missionId,
            HttpSession session) {

        if (!estConnecte(session)) {
            return erreur(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée ou utilisateur non connecté."
            );
        }

        if (!estAdmin(session)
                && !estAgent(session)
                && !estPersonnelLaboratoire(session)) {

            return erreur(
                    HttpStatus.FORBIDDEN,
                    "Votre rôle ne permet pas de confirmer la livraison des échantillons."
            );
        }

        MissionLivraison mission =
                missionService.getMissionParId(missionId);

        if (mission == null) {
            return erreur(
                    HttpStatus.NOT_FOUND,
                    "Mission introuvable."
            );
        }

        if (!missionAccessibleEnConsultation(
                missionId,
                mission,
                session)) {

            return erreur(
                    HttpStatus.FORBIDDEN,
                    "Vous n'êtes pas autorisé à confirmer la livraison pour cette mission."
            );
        }

        return null;
    }

    // =========================================================
    // CONTRÔLE D'ACCÈS POUR LA CONSULTATION
    // =========================================================

    private ResponseEntity<?> verifierAccesConsultation(
            String missionId,
            HttpSession session) {

        if (!estConnecte(session)) {
            return erreur(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée ou utilisateur non connecté."
            );
        }

        if (!estAdmin(session)
                && !estAgent(session)
                && !estPersonnelLaboratoire(session)) {

            return erreur(
                    HttpStatus.FORBIDDEN,
                    "Votre rôle ne permet pas de consulter les missions."
            );
        }

        MissionLivraison mission =
                missionService.getMissionParId(missionId);

        if (mission == null) {
            return erreur(
                    HttpStatus.NOT_FOUND,
                    "Mission introuvable."
            );
        }

        if (!missionAccessibleEnConsultation(
                missionId,
                mission,
                session)) {

            return erreur(
                    HttpStatus.FORBIDDEN,
                    "Vous n'êtes pas autorisé à consulter cette mission."
            );
        }

        return null;
    }

    // =========================================================
    // GET : TOUTES LES MISSIONS AUTORISÉES
    // =========================================================

    @GetMapping
    public ResponseEntity<?> getToutesLesMissions(HttpSession session) {

        System.out.println("[MISSION] Session : "
                + (session == null ? "null" : session.getId()));

        System.out.println("[MISSION] Utilisateur : "
                + getUtilisateurId(session));

        System.out.println("[MISSION] Rôle brut : "
                + (session == null ? null : session.getAttribute(AUTH_ROLE)));

        System.out.println("[MISSION] Rôle normalisé : "
                + getRole(session));

        if (!estConnecte(session)) {
            return erreur(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée ou utilisateur non connecté."
            );
        }

        if (estAdmin(session)) {
            return ResponseEntity.ok(
                    missionService.getToutesLesMissions()
            );
        }

        if (estAgent(session)) {
            return ResponseEntity.ok(
                    missionService.getMissionsParAgent(
                            getUtilisateurId(session)
                    )
            );
        }

        if (estPersonnelLaboratoire(session)) {

            Set<String> laboratoireIds =
                    getLaboratoireIdsPersonnel(session);

            System.out.println("[MISSION] Laboratoires du personnel : "
                    + laboratoireIds);

            if (laboratoireIds.isEmpty()) {
                return ResponseEntity.ok(List.of());
            }

            return ResponseEntity.ok(
                    missionRepository
                            .findDistinctByEchantillons_Demande_Laboratoire_IdIn(
                                    laboratoireIds
                            )
            );
        }

        return erreur(
                HttpStatus.FORBIDDEN,
                "Accès interdit. Rôle : " + getRole(session)
        );
    }

    // =========================================================
    // GET : UNE MISSION PAR IDENTIFIANT
    // =========================================================

    @GetMapping("/{id}")
    public ResponseEntity<?> getMissionParId(
            @PathVariable String id,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesConsultation(id, session);

        if (acces != null) {
            return acces;
        }

        return ResponseEntity.ok(
                missionService.getMissionParId(id)
        );
    }

    // =========================================================
    // GET : UNE MISSION PAR RÉFÉRENCE
    // =========================================================

    @GetMapping("/reference/{reference}")
    public ResponseEntity<?> getMissionParReference(
            @PathVariable String reference,
            HttpSession session) {

        if (!estConnecte(session)) {
            return erreur(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée."
            );
        }

        if (!estAdmin(session)
                && !estAgent(session)
                && !estPersonnelLaboratoire(session)) {

            return erreur(
                    HttpStatus.FORBIDDEN,
                    "Accès interdit."
            );
        }

        MissionLivraison mission =
                missionService.getMissionParReference(reference);

        if (mission == null) {
            return erreur(
                    HttpStatus.NOT_FOUND,
                    "Mission introuvable."
            );
        }

        if (!missionAccessibleEnConsultation(
                mission.getId(),
                mission,
                session)) {

            return erreur(
                    HttpStatus.FORBIDDEN,
                    "Cette mission ne vous est pas accessible."
            );
        }

        return ResponseEntity.ok(mission);
    }

    // =========================================================
    // GET : MISSIONS PAR AGENT
    // =========================================================

    @GetMapping("/agent/{agentId}")
    public ResponseEntity<?> getMissionsParAgent(
            @PathVariable String agentId,
            HttpSession session) {

        if (!estConnecte(session)) {
            return erreur(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée."
            );
        }

        if (estAdmin(session)) {
            return ResponseEntity.ok(
                    missionService.getMissionsParAgent(agentId)
            );
        }

        if (estAgent(session)) {

            String utilisateurId = getUtilisateurId(session);

            if (!utilisateurId.equals(agentId)) {
                return erreur(
                        HttpStatus.FORBIDDEN,
                        "Vous ne pouvez consulter que vos propres missions."
                );
            }

            return ResponseEntity.ok(
                    missionService.getMissionsParAgent(utilisateurId)
            );
        }

        return erreur(
                HttpStatus.FORBIDDEN,
                "Accès interdit."
        );
    }

    // =========================================================
    // GET : MISSIONS PAR STATUT
    // =========================================================

    @GetMapping("/statut/{statut}")
    public ResponseEntity<?> getMissionsParStatut(
            @PathVariable StatutMissionLivraison statut,
            HttpSession session) {

        if (!estConnecte(session)) {
            return erreur(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée."
            );
        }

        if (estAdmin(session)) {
            return ResponseEntity.ok(
                    missionService.getMissionsParStatut(statut)
            );
        }

        if (estAgent(session)) {

            String utilisateurId = getUtilisateurId(session);

            List<MissionLivraison> missions =
                    missionService.getMissionsParStatut(statut);

            List<MissionLivraison> missionsAgent = missions.stream()
                    .filter(mission ->
                            mission.getAgentLivraison() != null
                                    && utilisateurId.equals(
                                    mission.getAgentLivraison().getId()
                            )
                    )
                    .toList();

            return ResponseEntity.ok(missionsAgent);
        }

        if (estPersonnelLaboratoire(session)) {

            Set<String> laboratoireIds =
                    getLaboratoireIdsPersonnel(session);

            if (laboratoireIds.isEmpty()) {
                return ResponseEntity.ok(List.of());
            }

            return ResponseEntity.ok(
                    missionRepository
                            .findDistinctByStatutAndEchantillons_Demande_Laboratoire_IdIn(
                                    statut,
                                    laboratoireIds
                            )
            );
        }

        return erreur(
                HttpStatus.FORBIDDEN,
                "Accès interdit."
        );
    }

    // =========================================================
    // GET : ÉCHANTILLONS D'UNE MISSION
    // =========================================================

    @GetMapping("/{missionId}/echantillons")
    public ResponseEntity<?> getEchantillonsParMission(
            @PathVariable String missionId,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesConsultation(missionId, session);

        if (acces != null) {
            return acces;
        }

        List<Echantillon> echantillons =
                missionService.getEchantillonsParMission(missionId);

        return ResponseEntity.ok(echantillons);
    }

    // =========================================================
    // POST : CRÉER UNE MISSION
    // =========================================================

    @PostMapping
    public ResponseEntity<?> creerMission(
            @RequestBody MissionLivraison mission,
            HttpSession session) {

        if (!estConnecte(session)) {
            return erreur(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée ou utilisateur non connecté."
            );
        }

        if (!peutGererMissions(session)) {
            return erreur(
                    HttpStatus.FORBIDDEN,
                    "Seuls les administrateurs et agents de livraison peuvent créer une mission."
            );
        }

        if (mission == null) {
            return erreur(
                    HttpStatus.BAD_REQUEST,
                    "Les données de la mission sont obligatoires."
            );
        }

        if (estAgent(session)) {

            AgentLivraison agent = new AgentLivraison();
            agent.setId(getUtilisateurId(session));

            mission.setAgentLivraison(agent);
        }

        if (mission.getAgentLivraison() == null
                || mission.getAgentLivraison().getId() == null
                || mission.getAgentLivraison().getId().isBlank()) {

            return erreur(
                    HttpStatus.BAD_REQUEST,
                    "Un agent de livraison doit être associé à la mission."
            );
        }

        MissionLivraison nouvelleMission =
                missionService.creerMission(mission);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(nouvelleMission);
    }

    // =========================================================
    // PUT : MODIFIER UNE MISSION
    // =========================================================

    @PutMapping("/{id}")
    public ResponseEntity<?> modifierMission(
            @PathVariable String id,
            @RequestBody MissionLivraison mission,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesMission(id, session);

        if (acces != null) {
            return acces;
        }

        if (mission == null) {
            return erreur(
                    HttpStatus.BAD_REQUEST,
                    "Les données de modification sont obligatoires."
            );
        }

        MissionLivraison missionModifiee =
                missionService.modifierMission(id, mission);

        return ResponseEntity.ok(missionModifiee);
    }

    // =========================================================
    // PUT : AJOUTER UN ÉCHANTILLON À UNE MISSION
    // =========================================================

    @PutMapping("/{missionId}/echantillons/{echantillonId}")
    public ResponseEntity<?> ajouterEchantillon(
            @PathVariable String missionId,
            @PathVariable String echantillonId,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesMission(missionId, session);

        if (acces != null) {
            return acces;
        }

        MissionLivraison missionModifiee =
                missionService.ajouterEchantillon(
                        missionId,
                        echantillonId
                );

        return ResponseEntity.ok(missionModifiee);
    }

    // =========================================================
    // DELETE : RETIRER UN ÉCHANTILLON D'UNE MISSION
    // =========================================================

    @DeleteMapping("/{missionId}/echantillons/{echantillonId}")
    public ResponseEntity<?> retirerEchantillon(
            @PathVariable String missionId,
            @PathVariable String echantillonId,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesMission(missionId, session);

        if (acces != null) {
            return acces;
        }

        missionService.retirerEchantillon(
                missionId,
                echantillonId
        );

        return ResponseEntity.ok(
                "Échantillon retiré de la mission avec succès."
        );
    }

    // =========================================================
    // PUT : DÉMARRER UNE MISSION
    // =========================================================

    @PutMapping("/{id}/demarrer")
    public ResponseEntity<?> demarrerMission(
            @PathVariable String id,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesMission(id, session);

        if (acces != null) {
            return acces;
        }

        MissionLivraison mission =
                missionService.demarrerMission(id);

        return ResponseEntity.ok(mission);
    }

    // =========================================================
    // PUT : PRISE EN CHARGE D'UN ÉCHANTILLON
    // =========================================================

    @PutMapping("/{missionId}/echantillons/{echantillonId}/prise-en-charge")
    public ResponseEntity<?> prendreEnChargeEchantillon(
            @PathVariable String missionId,
            @PathVariable String echantillonId,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesMission(missionId, session);

        if (acces != null) {
            return acces;
        }

        Echantillon echantillon =
                missionService.prendreEnChargeEchantillon(
                        missionId,
                        echantillonId
                );

        return ResponseEntity.ok(echantillon);
    }

    // =========================================================
    // PUT : LIVRER UN ÉCHANTILLON
    // =========================================================

    @PutMapping("/{missionId}/echantillons/{echantillonId}/livrer")
    public ResponseEntity<?> livrerEchantillon(
            @PathVariable String missionId,
            @PathVariable String echantillonId,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesLivraisonEchantillon(missionId, session);

        if (acces != null) {
            return acces;
        }

        Echantillon echantillon =
                missionService.livrerEchantillon(
                        missionId,
                        echantillonId
                );

        return ResponseEntity.ok(echantillon);
    }

    // =========================================================
    // PUT : TERMINER UNE MISSION
    // =========================================================

    @PutMapping("/{id}/terminer")
    public ResponseEntity<?> terminerMission(
            @PathVariable String id,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesMission(id, session);

        if (acces != null) {
            return acces;
        }

        MissionLivraison mission =
                missionService.terminerMission(id);

        return ResponseEntity.ok(mission);
    }

    // =========================================================
    // PUT : ANNULER UNE MISSION
    // =========================================================

    @PutMapping("/{id}/annuler")
    public ResponseEntity<?> annulerMission(
            @PathVariable String id,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesMission(id, session);

        if (acces != null) {
            return acces;
        }

        MissionLivraison mission =
                missionService.annulerMission(id);

        return ResponseEntity.ok(mission);
    }

    // =========================================================
    // DELETE : SUPPRIMER UNE MISSION
    // =========================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<?> supprimerMission(
            @PathVariable String id,
            HttpSession session) {

        ResponseEntity<?> acces =
                verifierAccesMission(id, session);

        if (acces != null) {
            return acces;
        }

        missionService.supprimerMission(id);

        return ResponseEntity.ok(
                "Mission supprimée avec succès."
        );
    }
}