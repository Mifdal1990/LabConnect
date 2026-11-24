package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.AgentLivraison;
import com.labconnect.labconnect.entity.Echantillon;
import com.labconnect.labconnect.entity.MissionLivraison;
import com.labconnect.labconnect.entity.StatutEchantillon;
import com.labconnect.labconnect.entity.StatutMissionLivraison;

import com.labconnect.labconnect.repository.AgentLivraisonRepository;
import com.labconnect.labconnect.repository.EchantillonRepository;
import com.labconnect.labconnect.repository.MissionLivraisonRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class MissionLivraisonService {

    private final MissionLivraisonRepository missionRepository;
    private final AgentLivraisonRepository agentRepository;
    private final EchantillonRepository echantillonRepository;

    @PersistenceContext
    private EntityManager entityManager;

    public MissionLivraisonService(
            MissionLivraisonRepository missionRepository,
            AgentLivraisonRepository agentRepository,
            EchantillonRepository echantillonRepository) {

        this.missionRepository = missionRepository;
        this.agentRepository = agentRepository;
        this.echantillonRepository = echantillonRepository;
    }

    // ============================================================
    // GENERATION AUTOMATIQUE DE L'IDENTIFIANT
    // ============================================================

    private String genererIdentifiantUnique() {

        String id;

        do {
            id = UUID.randomUUID().toString();
        } while (missionRepository.existsById(id));

        return id;
    }

    // ============================================================
    // GENERATION AUTOMATIQUE DE LA REFERENCE
    // ============================================================

    private String genererReferenceUnique() {

        String date = LocalDateTime.now().format(
                DateTimeFormatter.ofPattern("yyyyMMdd")
        );

        String reference;

        do {
            String suffixe = UUID.randomUUID()
                    .toString()
                    .replace("-", "")
                    .substring(0, 6)
                    .toUpperCase();

            reference = "MIS-" + date + "-" + suffixe;

        } while (missionRepository.existsByReference(reference));

        return reference;
    }

    // ============================================================
    // CONSULTATION
    // ============================================================

    @Transactional(readOnly = true)
    public List<MissionLivraison> getToutesLesMissions() {
        return missionRepository.findAll();
    }

    @Transactional(readOnly = true)
    public MissionLivraison getMissionParId(String id) {

        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant de la mission est obligatoire."
            );
        }

        return missionRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Mission introuvable : " + id
                        )
                );
    }

    @Transactional(readOnly = true)
    public List<Echantillon> getEchantillonsParMission(
            String missionId) {

        getMissionParId(missionId);

        return echantillonRepository
                .findByMissionLivraison_Id(missionId);
    }

    @Transactional(readOnly = true)
    public MissionLivraison getMissionParReference(
            String reference) {

        if (reference == null || reference.isBlank()) {
            throw new IllegalArgumentException(
                    "La référence de la mission est obligatoire."
            );
        }

        return missionRepository.findByReference(reference)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Mission introuvable : " + reference
                        )
                );
    }

    @Transactional(readOnly = true)
    public List<MissionLivraison> getMissionsParAgent(
            String agentId) {

        return missionRepository.findByAgentLivraisonId(agentId);
    }

    @Transactional(readOnly = true)
    public List<MissionLivraison> getMissionsParStatut(
            StatutMissionLivraison statut) {

        return missionRepository.findByStatut(statut);
    }

    // ============================================================
    // OUTILS INTERNES
    // ============================================================

    private List<Echantillon> getEchantillonsMission(
            String missionId) {

        return echantillonRepository
                .findByMissionLivraison_Id(missionId);
    }

    private Echantillon getEchantillonParId(
            String echantillonId) {

        if (echantillonId == null || echantillonId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant de l'échantillon est obligatoire."
            );
        }

        return echantillonRepository.findById(echantillonId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Échantillon introuvable : " + echantillonId
                        )
                );
    }

    private Echantillon getEchantillonPourAffectationAvecVerrou(
            String echantillonId) {

        if (echantillonId == null || echantillonId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant de l'échantillon est obligatoire."
            );
        }

        Echantillon echantillon = entityManager.find(
                Echantillon.class,
                echantillonId,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (echantillon == null) {
            throw new RuntimeException(
                    "Échantillon introuvable : " + echantillonId
            );
        }

        return echantillon;
    }

    private void verifierMissionPlanifiee(
            MissionLivraison mission) {

        if (mission.getStatut()
                != StatutMissionLivraison.PLANIFIEE) {

            throw new RuntimeException(
                    "Cette opération est autorisée uniquement "
                            + "sur une mission planifiée."
            );
        }
    }

    private void verifierAppartenance(
            Echantillon echantillon,
            String missionId) {

        if (echantillon.getMissionLivraison() == null
                || !missionId.equals(
                echantillon.getMissionLivraison().getId())) {

            throw new RuntimeException(
                    "L'échantillon " + echantillon.getId()
                            + " n'appartient pas à cette mission."
            );
        }
    }

    /*
- Statuts autorisés avant le transport.
- NON_CONFORME et les échantillons non prélevés sont refusés.
     */
    private boolean estPretPourTransport(
            Echantillon echantillon) {

        return echantillon.getStatut() == StatutEchantillon.PRELEVE
                || echantillon.getStatut() == StatutEchantillon.CONFORME;
    }

    // ============================================================
    // ETAPE 1 : CREER UNE MISSION PLANIFIEE
    // ============================================================

    @Transactional
    public MissionLivraison creerMission(
            MissionLivraison mission) {

        if (mission == null) {
            throw new IllegalArgumentException(
                    "Les informations de la mission sont obligatoires."
            );
        }

        if (mission.getId() == null || mission.getId().isBlank()) {
            mission.setId(genererIdentifiantUnique());
        }

        if (missionRepository.existsById(mission.getId())) {
            throw new RuntimeException(
                    "Cet identifiant de mission existe déjà : "
                            + mission.getId()
            );
        }

        mission.setReference(genererReferenceUnique());

        if (mission.getAgentLivraison() == null
                || mission.getAgentLivraison().getId() == null
                || mission.getAgentLivraison().getId().isBlank()) {

            throw new IllegalArgumentException(
                    "Un agent de livraison est obligatoire."
            );
        }

        AgentLivraison agent = agentRepository
                .findById(mission.getAgentLivraison().getId())
                .orElseThrow(() ->
                        new RuntimeException(
                                "Agent de livraison introuvable."
                        )
                );

        if (!agent.isActif()) {
            throw new RuntimeException(
                    "Impossible d'affecter un agent inactif."
            );
        }

        if (mission.getDatePlanifiee() == null) {
            throw new IllegalArgumentException(
                    "La date planifiée est obligatoire."
            );
        }

        if (mission.getIdVehicule() == null
                || mission.getIdVehicule().isBlank()) {

            throw new IllegalArgumentException(
                    "Le véhicule est obligatoire."
            );
        }

        if (mission.getPointDepart() == null
                || mission.getPointDepart().isBlank()) {

            throw new IllegalArgumentException(
                    "Le point de départ est obligatoire."
            );
        }

        if (mission.getDestination() == null
                || mission.getDestination().isBlank()) {

            throw new IllegalArgumentException(
                    "La destination est obligatoire."
            );
        }

        mission.setAgentLivraison(agent);
        mission.setStatut(StatutMissionLivraison.PLANIFIEE);
        mission.setDateDebut(null);
        mission.setDateFin(null);

        return missionRepository.save(mission);
    }

    // ============================================================
    // MODIFIER UNE MISSION PLANIFIEE
    // ============================================================

    @Transactional
    public MissionLivraison modifierMission(
            String id,
            MissionLivraison donnees) {

        MissionLivraison mission = getMissionParId(id);

        if (donnees == null) {
            throw new IllegalArgumentException(
                    "Les nouvelles informations sont obligatoires."
            );
        }

        verifierMissionPlanifiee(mission);

        if (donnees.getDatePlanifiee() != null) {
            mission.setDatePlanifiee(donnees.getDatePlanifiee());
        }

        if (donnees.getIdVehicule() != null
                && !donnees.getIdVehicule().isBlank()) {

            mission.setIdVehicule(donnees.getIdVehicule());
        }

        if (donnees.getPointDepart() != null
                && !donnees.getPointDepart().isBlank()) {

            mission.setPointDepart(donnees.getPointDepart());
        }

        if (donnees.getDestination() != null
                && !donnees.getDestination().isBlank()) {

            mission.setDestination(donnees.getDestination());
        }

        if (donnees.getObservations() != null) {
            mission.setObservations(donnees.getObservations());
        }

        return missionRepository.save(mission);
    }

    // ============================================================
    // AJOUTER UN ECHANTILLON A UNE MISSION (AVEC VERROU ANTI-CONCURRENCE)
    // ============================================================

    @Transactional
    public MissionLivraison ajouterEchantillon(
            String missionId,
            String echantillonId) {

        MissionLivraison mission = getMissionParId(missionId);

        verifierMissionPlanifiee(mission);

        Echantillon echantillon =
                getEchantillonPourAffectationAvecVerrou(echantillonId);

        if (!estPretPourTransport(echantillon)) {
            throw new RuntimeException(
                    "Seul un échantillon PRELEVE ou CONFORME "
                            + "peut être affecté à une mission. "
                            + "Statut actuel : " + echantillon.getStatut()
            );
        }

        if (echantillon.getMissionLivraison() != null) {
            throw new RuntimeException(
                    "Cet échantillon appartient déjà à une mission."
            );
        }

        echantillon.setMissionLivraison(mission);

        echantillonRepository.saveAndFlush(echantillon);

        return mission;
    }

    // ============================================================
    // RETIRER UN ECHANTILLON D'UNE MISSION PLANIFIEE
    // ============================================================

    @Transactional
    public MissionLivraison retirerEchantillon(
            String missionId,
            String echantillonId) {

        MissionLivraison mission = getMissionParId(missionId);

        verifierMissionPlanifiee(mission);

        Echantillon echantillon =
                getEchantillonParId(echantillonId);

        verifierAppartenance(echantillon, missionId);

        if (!estPretPourTransport(echantillon)) {
            throw new RuntimeException(
                    "Seul un échantillon PRELEVE ou CONFORME "
                            + "peut être retiré. Statut actuel : "
                            + echantillon.getStatut()
            );
        }

        echantillon.setMissionLivraison(null);

        echantillonRepository.save(echantillon);

        return mission;
    }

    // ============================================================
    // ETAPE 2 : DEMARRER LE TRANSPORT
    // ============================================================

    @Transactional
    public MissionLivraison demarrerMission(
            String missionId) {

        MissionLivraison mission = getMissionParId(missionId);

        verifierMissionPlanifiee(mission);

        AgentLivraison agent = mission.getAgentLivraison();

        if (agent == null || !agent.isActif()) {
            throw new RuntimeException(
                    "La mission nécessite un agent actif."
            );
        }

        List<Echantillon> echantillons =
                getEchantillonsMission(missionId);

        if (echantillons.isEmpty()) {
            throw new RuntimeException(
                    "Impossible de démarrer une mission sans échantillon."
            );
        }

        for (Echantillon echantillon : echantillons) {

            if (!estPretPourTransport(echantillon)) {
                throw new RuntimeException(
                        "L'échantillon " + echantillon.getId()
                                + " n'est pas prêt pour le transport. "
                                + "Statut : " + echantillon.getStatut()
                );
            }
        }

        mission.setDateDebut(LocalDateTime.now());
        mission.setDateFin(null);
        mission.setStatut(StatutMissionLivraison.EN_COURS);

        return missionRepository.save(mission);
    }

    // ============================================================
    // ETAPE 3 : PRENDRE EN CHARGE UN ECHANTILLON
    // ============================================================

    @Transactional
    public Echantillon prendreEnChargeEchantillon(
            String missionId,
            String echantillonId) {

        MissionLivraison mission = getMissionParId(missionId);

        if (mission.getStatut()
                != StatutMissionLivraison.EN_COURS) {

            throw new RuntimeException(
                    "La mission doit être EN_COURS."
            );
        }

        Echantillon echantillon =
                getEchantillonParId(echantillonId);

        verifierAppartenance(echantillon, missionId);

        if (!estPretPourTransport(echantillon)) {
            throw new RuntimeException(
                    "L'échantillon ne peut pas être pris en charge. "
                            + "Statut actuel : " + echantillon.getStatut()
            );
        }

        AgentLivraison agent = mission.getAgentLivraison();

        if (agent == null || !agent.isActif()) {
            throw new RuntimeException(
                    "L'agent de la mission est absent ou inactif."
            );
        }

        echantillon.setAgentLivraison(agent);
        echantillon.setDatePriseEnCharge(LocalDateTime.now());
        echantillon.setStatut(StatutEchantillon.EN_TRANSIT);

        return echantillonRepository.save(echantillon);
    }

    // ============================================================
    // ETAPE 4 : CONFIRMER LA LIVRAISON AU LABORATOIRE
    // ============================================================

    @Transactional
    public Echantillon livrerEchantillon(
            String missionId,
            String echantillonId) {

        MissionLivraison mission = getMissionParId(missionId);

        if (mission.getStatut()
                != StatutMissionLivraison.EN_COURS) {

            throw new RuntimeException(
                    "La mission doit être EN_COURS pour livrer un échantillon."
            );
        }

        Echantillon echantillon =
                getEchantillonParId(echantillonId);

        verifierAppartenance(echantillon, missionId);

        if (echantillon.getStatut()
                != StatutEchantillon.EN_TRANSIT) {

            throw new RuntimeException(
                    "Seul un échantillon EN_TRANSIT peut être livré. "
                            + "Statut actuel : " + echantillon.getStatut()
            );
        }

        if (echantillon.getDatePriseEnCharge() == null
                || echantillon.getAgentLivraison() == null) {

            throw new RuntimeException(
                    "La prise en charge de l'échantillon doit être enregistrée "
                            + "avant sa livraison."
            );
        }

        echantillon.setDateLivraison(LocalDateTime.now());
        echantillon.setStatut(StatutEchantillon.RECU_LABO);

        return echantillonRepository.save(echantillon);
    }

    // ============================================================
    // ETAPE 5 : TERMINER LA MISSION
    // ============================================================

    @Transactional
    public MissionLivraison terminerMission(
            String missionId) {

        MissionLivraison mission = getMissionParId(missionId);

        if (mission.getStatut()
                != StatutMissionLivraison.EN_COURS) {

            throw new RuntimeException(
                    "Seule une mission EN_COURS peut être terminée."
            );
        }

        List<Echantillon> echantillons =
                getEchantillonsMission(missionId);

        if (echantillons.isEmpty()) {
            throw new RuntimeException(
                    "Impossible de terminer une mission sans échantillon."
            );
        }

        for (Echantillon echantillon : echantillons) {

            if (echantillon.getStatut()
                    != StatutEchantillon.RECU_LABO) {

                throw new RuntimeException(
                        "Mission non terminable : l'échantillon "
                                + echantillon.getId()
                                + " n'a pas encore été reçu au laboratoire."
                );
            }

            if (echantillon.getDateLivraison() == null) {
                throw new RuntimeException(
                        "La date de livraison de l'échantillon "
                                + echantillon.getId()
                                + " n'est pas enregistrée."
                );
            }
        }

        mission.setDateFin(LocalDateTime.now());
        mission.setStatut(StatutMissionLivraison.TERMINEE);

        return missionRepository.save(mission);
    }

    // ============================================================
    // ANNULER UNE MISSION PLANIFIEE
    // ============================================================

    @Transactional
    public MissionLivraison annulerMission(
            String missionId) {

        MissionLivraison mission = getMissionParId(missionId);

        verifierMissionPlanifiee(mission);

        List<Echantillon> echantillons =
                getEchantillonsMission(missionId);

        for (Echantillon echantillon : echantillons) {

            if (!estPretPourTransport(echantillon)) {
                throw new RuntimeException(
                        "Impossible d'annuler la mission : l'échantillon "
                                + echantillon.getId()
                                + " n'est plus dans un statut autorisé. "
                                + "Statut actuel : " + echantillon.getStatut()
                );
            }

            echantillon.setMissionLivraison(null);

            echantillonRepository.save(echantillon);
        }

        mission.setStatut(StatutMissionLivraison.ANNULEE);

        return missionRepository.save(mission);
    }

    // ============================================================
    // SUPPRIMER UNE MISSION PLANIFIEE
    // ============================================================

    @Transactional
    public void supprimerMission(String missionId) {

        MissionLivraison mission = getMissionParId(missionId);

        verifierMissionPlanifiee(mission);

        List<Echantillon> echantillons =
                getEchantillonsMission(missionId);

        for (Echantillon echantillon : echantillons) {

            if (!estPretPourTransport(echantillon)) {
                throw new RuntimeException(
                        "Impossible de supprimer la mission : "
                                + "un échantillon n'est plus dans un statut "
                                + "autorisé. Statut actuel : "
                                + echantillon.getStatut()
                );
            }

            echantillon.setMissionLivraison(null);

            echantillonRepository.save(echantillon);
        }

        missionRepository.delete(mission);
    }
}