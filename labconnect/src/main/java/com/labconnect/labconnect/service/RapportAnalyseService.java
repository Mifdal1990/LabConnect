
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.DemandeAnalyse;
import com.labconnect.labconnect.entity.Patient;
import com.labconnect.labconnect.entity.RapportAnalyse;
import com.labconnect.labconnect.entity.ResultatAnalyse;
import com.labconnect.labconnect.entity.StatutRapport;
import com.labconnect.labconnect.entity.TypeTest;

import com.labconnect.labconnect.repository.DemandeAnalyseRepository;
import com.labconnect.labconnect.repository.RapportAnalyseRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class RapportAnalyseService {

    private final RapportAnalyseRepository rapportAnalyseRepository;
    private final DemandeAnalyseRepository demandeAnalyseRepository;
    private final ResultatAnalyseService resultatAnalyseService;
    private final NotificationService notificationService;

    @PersistenceContext
    private EntityManager entityManager;

    public RapportAnalyseService(
            RapportAnalyseRepository rapportAnalyseRepository,
            DemandeAnalyseRepository demandeAnalyseRepository,
            ResultatAnalyseService resultatAnalyseService,
            NotificationService notificationService) {

        this.rapportAnalyseRepository = rapportAnalyseRepository;
        this.demandeAnalyseRepository = demandeAnalyseRepository;
        this.resultatAnalyseService = resultatAnalyseService;
        this.notificationService = notificationService;
    }

    // =========================================================
    // LECTURE
    // =========================================================

    @Transactional(readOnly = true)
    public List<RapportAnalyse> getTousLesRapports() {
        return rapportAnalyseRepository.findAll();
    }

    @Transactional(readOnly = true)
    public RapportAnalyse getRapportParId(String id) {

        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant du rapport est obligatoire.");
        }

        return rapportAnalyseRepository.findWithDemandeById(id.trim())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Rapport introuvable : " + id));
    }

    @Transactional(readOnly = true)
    public RapportAnalyse getRapportParDemande(String demandeId) {

        if (demandeId == null || demandeId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant de la demande est obligatoire.");
        }

        return rapportAnalyseRepository.findByDemandeId(demandeId.trim())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Aucun rapport trouvé pour la demande : " + demandeId));
    }

    // =========================================================
    // RAPPORTS DU MÉDECIN
    // =========================================================

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getRapportsDuMedecin(String medecinId) {

        if (medecinId == null || medecinId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant du médecin est obligatoire.");
        }

        String identifiantMedecin = medecinId.trim();

        List<RapportAnalyse> rapports = rapportAnalyseRepository.findAll();

        List<Map<String, Object>> reponse = new ArrayList<>();

        for (RapportAnalyse rapport : rapports) {

            if (rapport == null || rapport.getDemande() == null) {
                continue;
            }

            DemandeAnalyse demande = rapport.getDemande();

            if (demande.getMedecin() == null
                    || demande.getMedecin().getId() == null) {
                continue;
            }

            String idMedecinDemande =
                    demande.getMedecin().getId().trim();

            if (!identifiantMedecin.equalsIgnoreCase(idMedecinDemande)) {
                continue;
            }

            // Le médecin consulte uniquement les rapports validés ou archivés.
            if (rapport.getStatut() != StatutRapport.VALIDE
                    && rapport.getStatut() != StatutRapport.ARCHIVE) {
                continue;
            }

            // =================================================
            // INFORMATIONS DU RAPPORT
            // =================================================

            Map<String, Object> rapportMap = new LinkedHashMap<>();

            rapportMap.put("id", rapport.getId());
            rapportMap.put("dateCreation", rapport.getDateCreation());
            rapportMap.put("conclusion", rapport.getConclusion());
            rapportMap.put("commentaire", rapport.getCommentaire());
            rapportMap.put("statut", rapport.getStatut());

            // =================================================
            // INFORMATIONS DE LA DEMANDE
            // =================================================

            Map<String, Object> demandeMap = new LinkedHashMap<>();

            demandeMap.put("id", demande.getId());
            demandeMap.put("reference", demande.getReference());
            demandeMap.put("dateCreation", demande.getDateCreation());
            demandeMap.put("statut", demande.getStatut());

            // =================================================
            // INFORMATIONS DU PATIENT
            // =================================================

            Patient patient = demande.getPatient();

            if (patient != null) {

                Map<String, Object> patientMap = new LinkedHashMap<>();

                patientMap.put("id", patient.getId());
                patientMap.put("nom", patient.getNom());
                patientMap.put("prenom", patient.getPrenom());
                patientMap.put("dateNaissance", patient.getDateNaissance());
                patientMap.put("genre", patient.getGenre());
                patientMap.put("telephone", patient.getTelephone());

                demandeMap.put("patient", patientMap);
            }

            rapportMap.put("demande", demandeMap);

            // =================================================
            // RÉSULTATS DE LA DEMANDE
            // =================================================

            List<ResultatAnalyse> resultats =
                    resultatAnalyseService.getResultatsParDemande(
                            demande.getId());

            List<Map<String, Object>> resultatsMap = new ArrayList<>();

            if (resultats != null) {

                for (ResultatAnalyse resultat : resultats) {

                    if (resultat == null) {
                        continue;
                    }

                    Map<String, Object> resultatMap =
                            new LinkedHashMap<>();

                    resultatMap.put("id", resultat.getId());
                    resultatMap.put("dateResultat",
                            resultat.getDateResultat());
                    resultatMap.put("valeur", resultat.getValeur());
                    resultatMap.put("unite", resultat.getUnite());

                    resultatMap.put("valeurReferenceMin",
                            resultat.getValeurReferenceMin());

                    resultatMap.put("valeurReferenceMax",
                            resultat.getValeurReferenceMax());

                    resultatMap.put("interpretation",
                            resultat.getInterpretation());

                    resultatMap.put("commentaire",
                            resultat.getCommentaire());

                    resultatMap.put("anormal",
                            resultat.getAnormal());

                    TypeTest typeTest = resultat.getTypeTest();

                    if (typeTest != null) {

                        Map<String, Object> typeTestMap =
                                new LinkedHashMap<>();

                        typeTestMap.put("id", typeTest.getId());
                        typeTestMap.put("code", typeTest.getCode());
                        typeTestMap.put("intitule",
                                typeTest.getIntitule());
                        typeTestMap.put("description",
                                typeTest.getDescription());

                        resultatMap.put("typeTest", typeTestMap);
                    }

                    resultatsMap.add(resultatMap);
                }
            }

            rapportMap.put("resultats", resultatsMap);

            reponse.add(rapportMap);
        }

        return reponse;
    }

    // =========================================================
    // IDENTIFIANT
    // =========================================================

    private String genererIdRapport() {

        int numero = 1;
        String id;

        do {
            id = String.format("RAP-%03d", numero);
            numero++;
        } while (rapportAnalyseRepository.existsById(id));

        return id;
    }

    // =========================================================
    // CRÉATION OU RÉUTILISATION D'UN RAPPORT
    // =========================================================

    public RapportAnalyse creerRapport(RapportAnalyse rapport) {

        if (rapport == null) {
            throw new IllegalArgumentException(
                    "Les informations du rapport sont obligatoires.");
        }

        if (rapport.getDemande() == null
                || rapport.getDemande().getId() == null
                || rapport.getDemande().getId().isBlank()) {

            throw new IllegalArgumentException(
                    "Une demande d'analyse doit être sélectionnée.");
        }

        String demandeId = rapport.getDemande().getId().trim();

        DemandeAnalyse demande = demandeAnalyseRepository
                .findById(demandeId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Demande d'analyse introuvable : " + demandeId));

        var rapportExistant =
                rapportAnalyseRepository.findByDemandeId(demandeId);

        if (rapportExistant.isPresent()) {
            return rapportExistant.get();
        }

        RapportAnalyse nouveauRapport = new RapportAnalyse();

        nouveauRapport.setId(genererIdRapport());
        nouveauRapport.setDemande(demande);
        nouveauRapport.setDateCreation(LocalDateTime.now());
        nouveauRapport.setConclusion(rapport.getConclusion());
        nouveauRapport.setCommentaire(rapport.getCommentaire());
        nouveauRapport.setStatut(StatutRapport.BROUILLON);
        nouveauRapport.setResultats(new ArrayList<>());

        return rapportAnalyseRepository.save(nouveauRapport);
    }

    // =========================================================
    // MODIFICATION
    // =========================================================

    public RapportAnalyse modifierRapport(
            String id,
            RapportAnalyse modifications) {

        if (modifications == null) {
            throw new IllegalArgumentException(
                    "Les informations de modification sont obligatoires.");
        }

        RapportAnalyse rapport = getRapportParId(id);

        if (!rapport.estModifiable()) {
            throw new IllegalStateException(
                    "Un rapport validé ou archivé ne peut plus être modifié.");
        }

        rapport.setConclusion(modifications.getConclusion());
        rapport.setCommentaire(modifications.getCommentaire());

        return rapportAnalyseRepository.save(rapport);
    }

    // =========================================================
    // CHANGEMENT DE STATUT ET NOTIFICATION
    // =========================================================

    public RapportAnalyse changerStatut(
            String id,
            StatutRapport nouveauStatut) {

        if (nouveauStatut == null) {
            throw new IllegalArgumentException(
                    "Le nouveau statut est obligatoire.");
        }

        RapportAnalyse rapport = getRapportParId(id);

        StatutRapport ancienStatut = rapport.getStatut();

        if (ancienStatut == null) {
            throw new IllegalStateException(
                    "Le rapport ne possède pas de statut.");
        }

        boolean transitionAutorisee =
                (ancienStatut == StatutRapport.BROUILLON
                        && nouveauStatut == StatutRapport.EN_COURS)
                        || (ancienStatut == StatutRapport.EN_COURS
                        && nouveauStatut == StatutRapport.TERMINE)
                        || (ancienStatut == StatutRapport.TERMINE
                        && nouveauStatut == StatutRapport.VALIDE)
                        || (ancienStatut == StatutRapport.VALIDE
                        && nouveauStatut == StatutRapport.ARCHIVE);

        if (!transitionAutorisee) {
            throw new IllegalStateException(
                    "Transition de statut non autorisée : "
                            + ancienStatut + " vers " + nouveauStatut);
        }

        if ((nouveauStatut == StatutRapport.TERMINE
                || nouveauStatut == StatutRapport.VALIDE)
                && !rapport.possedeUneConclusion()) {

            throw new IllegalStateException(
                    "Une conclusion est obligatoire pour terminer "
                            + "ou valider le rapport.");
        }

        rapport.setStatut(nouveauStatut);

        RapportAnalyse rapportEnregistre =
                rapportAnalyseRepository.save(rapport);

        if (ancienStatut == StatutRapport.TERMINE
                && nouveauStatut == StatutRapport.VALIDE) {

            notificationService.notifierRapportValide(
                    rapport.getDemande());
        }

        return rapportEnregistre;
    }

    public RapportAnalyse validerRapport(String id) {
        return changerStatut(id, StatutRapport.VALIDE);
    }

    public RapportAnalyse archiverRapport(String id) {
        return changerStatut(id, StatutRapport.ARCHIVE);
    }

    // =========================================================
    // SUPPRESSION
    // =========================================================

    public void supprimerRapport(String id) {

        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant du rapport est obligatoire.");
        }

        RapportAnalyse rapport = rapportAnalyseRepository
                .findById(id.trim())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Rapport introuvable : " + id));

        if (rapport.estArchive()) {
            throw new IllegalStateException(
                    "Un rapport archivé ne peut pas être supprimé.");
        }

        entityManager.createQuery(
                        "UPDATE ResultatAnalyse r "
                                + "SET r.rapport = NULL "
                                + "WHERE r.rapport.id = :rapportId")
                .setParameter("rapportId", id.trim())
                .executeUpdate();

        rapportAnalyseRepository.delete(rapport);
        rapportAnalyseRepository.flush();
    }
}
