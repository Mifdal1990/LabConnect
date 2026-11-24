
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.DemandeAnalyse;
import com.labconnect.labconnect.entity.DocumentResultat;
import com.labconnect.labconnect.entity.PersonnelLaboratoire;
import com.labconnect.labconnect.entity.RapportAnalyse;
import com.labconnect.labconnect.entity.ResultatAnalyse;
import com.labconnect.labconnect.entity.StatutDemande;
import com.labconnect.labconnect.entity.StatutRapport;
import com.labconnect.labconnect.entity.TypeTest;

import com.labconnect.labconnect.repository.DemandeAnalyseRepository;
import com.labconnect.labconnect.repository.RapportAnalyseRepository;
import com.labconnect.labconnect.repository.ResultatAnalyseRepository;
import com.labconnect.labconnect.repository.TypeTestRepository;
import com.labconnect.labconnect.repository.PersonnelLaboratoireRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
@Transactional
public class ResultatAnalyseService {

    private final ResultatAnalyseRepository resultatAnalyseRepository;
    private final DemandeAnalyseRepository demandeAnalyseRepository;
    private final TypeTestRepository typeTestRepository;
    private final RapportAnalyseRepository rapportAnalyseRepository;
    private final PersonnelLaboratoireRepository personnelLaboratoireRepository;

    public ResultatAnalyseService(
            ResultatAnalyseRepository resultatAnalyseRepository,
            DemandeAnalyseRepository demandeAnalyseRepository,
            TypeTestRepository typeTestRepository,
            RapportAnalyseRepository rapportAnalyseRepository,
            PersonnelLaboratoireRepository personnelLaboratoireRepository) {

        this.resultatAnalyseRepository = resultatAnalyseRepository;
        this.demandeAnalyseRepository = demandeAnalyseRepository;
        this.typeTestRepository = typeTestRepository;
        this.rapportAnalyseRepository = rapportAnalyseRepository;
        this.personnelLaboratoireRepository = personnelLaboratoireRepository;
    }

    // =========================================================
    // IDENTIFICATION DU RÔLE
    // =========================================================

    private boolean estPersonnelLaboratoire(String role) {

        if (role == null || role.isBlank()) {
            return false;
        }

        String roleNormalise = role.trim().toUpperCase(Locale.ROOT);

        if (roleNormalise.startsWith("ROLE_")) {
            roleNormalise = roleNormalise.substring(5);
        }

        return roleNormalise.equals("PERSONNEL_LABORATOIRE")
                || roleNormalise.equals("PERSONNEL_LABO");
    }

    // =========================================================
    // CONTRÔLE D'ACCÈS AU LABORATOIRE
    // =========================================================

    private void verifierAccesLaboratoire(
            String utilisateurId,
            String role,
            DemandeAnalyse demande) {

        if (!estPersonnelLaboratoire(role)) {
            return;
        }

        if (utilisateurId == null || utilisateurId.isBlank()) {
            throw new SecurityException("Utilisateur non authentifié.");
        }

        if (demande == null || demande.getLaboratoire() == null) {
            throw new SecurityException(
                    "Cette demande n'est attribuée à aucun laboratoire.");
        }

        String laboratoireId = demande.getLaboratoire().getId();

        if (laboratoireId == null || laboratoireId.isBlank()) {
            throw new SecurityException(
                    "Le laboratoire de cette demande est introuvable.");
        }

        PersonnelLaboratoire personnel =
                personnelLaboratoireRepository.findById(utilisateurId)
                        .orElseThrow(() -> new SecurityException(
                                "Votre compte (" + utilisateurId
                                        + ") ne correspond à aucun personnel de laboratoire."));

        boolean affecte = personnel.getLaboratoires() != null
                && personnel.getLaboratoires().stream()
                .filter(Objects::nonNull)
                .anyMatch(laboratoire ->
                        laboratoireId.equals(laboratoire.getId()));

        if (!affecte) {
            throw new SecurityException(
                    "Accès refusé : le personnel " + utilisateurId
                            + " n'est pas affecté au laboratoire "
                            + laboratoireId + ".");
        }
    }

    // =========================================================
    // LECTURE
    // =========================================================

    /*
     * Méthode conservée pour compatibilité avec les autres
     * services du projet.
     *
     * Dans les contrôleurs exposés à l'utilisateur, privilégier
     * la méthode avec utilisateurId et role.
     */
    @Transactional(readOnly = true)
    public List<ResultatAnalyse> getTousLesResultats() {
        return resultatAnalyseRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<ResultatAnalyse> getTousLesResultats(
            String utilisateurId,
            String role) {

        if (estPersonnelLaboratoire(role)) {

            if (utilisateurId == null || utilisateurId.isBlank()) {
                throw new SecurityException(
                        "Personnel de laboratoire non authentifié.");
            }

            PersonnelLaboratoire personnel =
                    personnelLaboratoireRepository.findById(utilisateurId)
                            .orElseThrow(() -> new SecurityException(
                                    "Votre compte ne correspond à aucun personnel de laboratoire."));

            if (personnel.getLaboratoires() == null
                    || personnel.getLaboratoires().isEmpty()) {

                return List.of();
            }

            return resultatAnalyseRepository
                    .findByLaboratoiresDuPersonnel(utilisateurId);
        }

        return resultatAnalyseRepository.findAll();
    }

    @Transactional(readOnly = true)
    public ResultatAnalyse getResultatParId(String id) {

        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant du résultat est obligatoire.");
        }

        return resultatAnalyseRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Résultat introuvable : " + id));
    }

    @Transactional(readOnly = true)
    public ResultatAnalyse getResultatParId(
            String id,
            String utilisateurId,
            String role) {

        ResultatAnalyse resultat = getResultatParId(id);

        verifierAccesLaboratoire(
                utilisateurId,
                role,
                resultat.getDemande()
        );

        return resultat;
    }

    @Transactional(readOnly = true)
    public List<ResultatAnalyse> getResultatsParDemande(String demandeId) {

        if (demandeId == null || demandeId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant de la demande est obligatoire.");
        }

        if (!demandeAnalyseRepository.existsById(demandeId)) {
            throw new IllegalArgumentException(
                    "Demande d'analyse introuvable : " + demandeId);
        }

        return resultatAnalyseRepository.findByDemandeId(demandeId);
    }

    @Transactional(readOnly = true)
    public List<ResultatAnalyse> getResultatsParDemande(
            String demandeId,
            String utilisateurId,
            String role) {

        if (demandeId == null || demandeId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant de la demande est obligatoire.");
        }

        DemandeAnalyse demande = demandeAnalyseRepository.findById(demandeId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Demande d'analyse introuvable : " + demandeId));

        verifierAccesLaboratoire(
                utilisateurId,
                role,
                demande
        );

        return resultatAnalyseRepository.findByDemandeId(demandeId);
    }

    @Transactional(readOnly = true)
    public List<ResultatAnalyse> getResultatsParRapport(String rapportId) {

        if (rapportId == null || rapportId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant du rapport est obligatoire.");
        }

        if (!rapportAnalyseRepository.existsById(rapportId)) {
            throw new IllegalArgumentException(
                    "Rapport introuvable : " + rapportId);
        }

        return resultatAnalyseRepository.findByRapportId(rapportId);
    }

    @Transactional(readOnly = true)
    public List<ResultatAnalyse> getResultatsParRapport(
            String rapportId,
            String utilisateurId,
            String role) {

        if (rapportId == null || rapportId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant du rapport est obligatoire.");
        }

        RapportAnalyse rapport = rapportAnalyseRepository.findById(rapportId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Rapport introuvable : " + rapportId));

        verifierAccesLaboratoire(
                utilisateurId,
                role,
                rapport.getDemande()
        );

        return resultatAnalyseRepository.findByRapportId(rapportId);
    }

    // =========================================================
    // CRÉATION
    // =========================================================

    public ResultatAnalyse creerResultat(
            ResultatAnalyse resultat,
            String utilisateurId,
            String role) {

        if (resultat == null
                || resultat.getDemande() == null
                || resultat.getDemande().getId() == null
                || resultat.getDemande().getId().isBlank()) {

            throw new IllegalArgumentException(
                    "La demande d'analyse est obligatoire.");
        }

        DemandeAnalyse demande = demandeAnalyseRepository
                .findById(resultat.getDemande().getId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Demande d'analyse introuvable."));

        verifierAccesLaboratoire(
                utilisateurId,
                role,
                demande
        );

        return creerResultatInterne(resultat);
    }

    /*
     * Conservée pour compatibilité avec les éventuels appels internes.
     * Ne pas exposer cette surcharge sans contrôle d'accès dans
     * un contrôleur accessible aux personnels de laboratoire.
     */
    public ResultatAnalyse creerResultat(ResultatAnalyse resultat) {
        return creerResultatInterne(resultat);
    }

    private ResultatAnalyse creerResultatInterne(
            ResultatAnalyse resultat) {

        if (resultat == null) {
            throw new IllegalArgumentException(
                    "Les données du résultat sont obligatoires.");
        }

        if (resultat.getDemande() == null
                || resultat.getDemande().getId() == null
                || resultat.getDemande().getId().isBlank()) {

            throw new IllegalArgumentException(
                    "La demande d'analyse est obligatoire.");
        }

        if (resultat.getTypeTest() == null
                || resultat.getTypeTest().getId() == null
                || resultat.getTypeTest().getId().isBlank()) {

            throw new IllegalArgumentException(
                    "Le type de test est obligatoire.");
        }

        String demandeId = resultat.getDemande().getId();
        String typeTestId = resultat.getTypeTest().getId();

        DemandeAnalyse demande = demandeAnalyseRepository.findById(demandeId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Demande d'analyse introuvable : " + demandeId));

        if (demande.getStatut() == StatutDemande.ANNULE) {
            throw new IllegalArgumentException(
                    "Impossible de créer un résultat pour une demande annulée.");
        }

        TypeTest typeTest = typeTestRepository.findById(typeTestId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Type de test introuvable : " + typeTestId));

        boolean testAssocie = demande.getTests() != null
                && demande.getTests().stream()
                .anyMatch(test -> test != null
                        && Objects.equals(test.getId(), typeTest.getId()));

        if (!testAssocie) {
            throw new IllegalArgumentException(
                    "Le type de test n'est pas associé à cette demande.");
        }

        RapportAnalyse rapport = null;

        if (resultat.getRapport() != null
                && resultat.getRapport().getId() != null
                && !resultat.getRapport().getId().isBlank()) {

            String rapportId = resultat.getRapport().getId();

            rapport = rapportAnalyseRepository.findById(rapportId)
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Rapport introuvable : " + rapportId));

            if (rapport.getDemande() == null
                    || !Objects.equals(
                    demandeId,
                    rapport.getDemande().getId())) {

                throw new IllegalArgumentException(
                        "Le rapport sélectionné n'appartient pas à la même demande.");
            }

            verifierRapportModifiable(rapport);
        }

        resultat.setId(genererIdentifiant());
        resultat.setDemande(demande);
        resultat.setTypeTest(typeTest);
        resultat.setRapport(rapport);

        if (resultat.getDateResultat() == null) {
            resultat.setDateResultat(LocalDateTime.now());
        }

        resultat.setAnormal(determinerAnormalite(resultat));

        ResultatAnalyse resultatEnregistre =
                resultatAnalyseRepository.save(resultat);

        resultatAnalyseRepository.flush();

        actualiserStatutDemande(demande);

        return resultatEnregistre;
    }

    // =========================================================
    // CRÉATION AUTOMATIQUE D'UN RÉSULTAT DOCUMENTAIRE
    // =========================================================

    /*
     * Cette méthode est appelée après l'enregistrement d'un PDF.
     * Elle crée une ligne RES-xxx sans inventer de type de test,
     * de valeur ou d'interprétation médicale.
     */
    public ResultatAnalyse creerResultatDocument(DocumentResultat document) {

        if (document == null
                || document.getId() == null
                || document.getId().isBlank()
                || document.getDemande() == null
                || document.getDemande().getId() == null) {

            throw new IllegalArgumentException(
                    "Le document PDF et sa demande sont obligatoires.");
        }

        return resultatAnalyseRepository.findByDocumentId(document.getId())
                .orElseGet(() -> {
                    ResultatAnalyse resultat = new ResultatAnalyse();
                    resultat.setId(genererIdentifiant());
                    resultat.setDemande(document.getDemande());
                    resultat.setDocument(document);
                    resultat.setTypeTest(null);
                    resultat.setRapport(null);
                    resultat.setDateResultat(
                            document.getDateImportation() != null
                                    ? document.getDateImportation()
                                    : LocalDateTime.now()
                    );
                    resultat.setValeur(null);
                    resultat.setUnite(null);
                    resultat.setValeurReferenceMin(null);
                    resultat.setValeurReferenceMax(null);
                    resultat.setInterpretation(
                            "Document PDF associé : "
                                    + document.getNomFichierOriginal()
                    );
                    resultat.setCommentaire(null);
                    resultat.setAnormal(Boolean.FALSE);

                    return resultatAnalyseRepository.saveAndFlush(resultat);
                });
    }

    public String obtenirIdResultatDocument(String documentId) {
        if (documentId == null || documentId.isBlank()) {
            return null;
        }

        return resultatAnalyseRepository.findByDocumentId(documentId)
                .map(ResultatAnalyse::getId)
                .orElse(null);
    }

    /*
     * Supprime uniquement la ligne RES documentaire liée au PDF.
     * Les résultats médicaux classiques ne sont pas concernés.
     */
    public void supprimerResultatDocument(String documentId) {

        if (documentId == null || documentId.isBlank()) {
            return;
        }

        resultatAnalyseRepository.findByDocumentId(documentId)
                .ifPresent(resultat -> {
                    resultatAnalyseRepository.delete(resultat);
                    resultatAnalyseRepository.flush();
                });
    }

    // =========================================================
    // MODIFICATION
    // =========================================================

    public ResultatAnalyse modifierResultat(
            String id,
            ResultatAnalyse nouvellesDonnees,
            String utilisateurId,
            String role) {

        ResultatAnalyse resultat = getResultatParId(id);

        verifierAccesLaboratoire(
                utilisateurId,
                role,
                resultat.getDemande()
        );

        return modifierResultatInterne(id, nouvellesDonnees);
    }

    public ResultatAnalyse modifierResultat(
            String id,
            ResultatAnalyse nouvellesDonnees) {

        return modifierResultatInterne(id, nouvellesDonnees);
    }

    private ResultatAnalyse modifierResultatInterne(
            String id,
            ResultatAnalyse nouvellesDonnees) {

        if (nouvellesDonnees == null) {
            throw new IllegalArgumentException(
                    "Les nouvelles données sont obligatoires.");
        }

        ResultatAnalyse resultat = getResultatParId(id);

        if (resultat.getRapport() != null) {
            verifierRapportModifiable(resultat.getRapport());
        }

        if (resultat.getDemande() != null
                && resultat.getDemande().getStatut() == StatutDemande.ANNULE) {

            throw new IllegalArgumentException(
                    "Impossible de modifier le résultat d'une demande annulée.");
        }

        resultat.setValeur(nouvellesDonnees.getValeur());
        resultat.setUnite(nouvellesDonnees.getUnite());
        resultat.setValeurReferenceMin(
                nouvellesDonnees.getValeurReferenceMin());
        resultat.setValeurReferenceMax(
                nouvellesDonnees.getValeurReferenceMax());
        resultat.setInterpretation(nouvellesDonnees.getInterpretation());
        resultat.setCommentaire(nouvellesDonnees.getCommentaire());

        resultat.setAnormal(determinerAnormalite(resultat));

        ResultatAnalyse resultatModifie =
                resultatAnalyseRepository.save(resultat);

        resultatAnalyseRepository.flush();

        if (resultat.getDemande() != null) {
            actualiserStatutDemande(resultat.getDemande());
        }

        return resultatModifie;
    }

    // =========================================================
    // ASSOCIATION AU RAPPORT
    // =========================================================

    public ResultatAnalyse associerAuRapport(
            String resultatId,
            String rapportId,
            String utilisateurId,
            String role) {

        ResultatAnalyse resultat = getResultatParId(resultatId);

        verifierAccesLaboratoire(
                utilisateurId,
                role,
                resultat.getDemande()
        );

        if (rapportId == null || rapportId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant du rapport est obligatoire.");
        }

        RapportAnalyse rapport = rapportAnalyseRepository.findById(rapportId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Rapport introuvable : " + rapportId));

        verifierAccesLaboratoire(
                utilisateurId,
                role,
                rapport.getDemande()
        );

        return associerAuRapportInterne(resultatId, rapportId);
    }

    public ResultatAnalyse associerAuRapport(
            String resultatId,
            String rapportId) {

        return associerAuRapportInterne(resultatId, rapportId);
    }

    private ResultatAnalyse associerAuRapportInterne(
            String resultatId,
            String rapportId) {

        ResultatAnalyse resultat = getResultatParId(resultatId);

        if (rapportId == null || rapportId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant du rapport est obligatoire.");
        }

        RapportAnalyse rapport = rapportAnalyseRepository.findById(rapportId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Rapport introuvable : " + rapportId));

        if (resultat.getDemande() == null
                || rapport.getDemande() == null
                || !Objects.equals(
                resultat.getDemande().getId(),
                rapport.getDemande().getId())) {

            throw new IllegalArgumentException(
                    "Le résultat et le rapport doivent appartenir à la même demande.");
        }

        verifierRapportModifiable(rapport);

        if (resultat.getRapport() != null
                && !rapportId.equals(resultat.getRapport().getId())) {

            verifierRapportModifiable(resultat.getRapport());
        }

        resultat.setRapport(rapport);

        return resultatAnalyseRepository.save(resultat);
    }

    // =========================================================
    // SUPPRESSION
    // =========================================================

    public void supprimerResultat(
            String id,
            String utilisateurId,
            String role) {

        ResultatAnalyse resultat = getResultatParId(id);

        verifierAccesLaboratoire(
                utilisateurId,
                role,
                resultat.getDemande()
        );

        supprimerResultatInterne(id);
    }

    public void supprimerResultat(String id) {
        supprimerResultatInterne(id);
    }

    private void supprimerResultatInterne(String id) {

        ResultatAnalyse resultat = getResultatParId(id);

        if (resultat.getRapport() != null) {
            verifierRapportModifiable(resultat.getRapport());
        }

        DemandeAnalyse demande = resultat.getDemande();

        if (demande != null
                && demande.getStatut() == StatutDemande.ANNULE) {

            throw new IllegalArgumentException(
                    "Impossible de supprimer un résultat lié à une demande annulée.");
        }

        resultatAnalyseRepository.delete(resultat);
        resultatAnalyseRepository.flush();

        if (demande != null) {
            actualiserStatutDemande(demande);
        }
    }

    // =========================================================
    // MISE À JOUR AUTOMATIQUE DU STATUT DE LA DEMANDE
    // =========================================================

    private void actualiserStatutDemande(DemandeAnalyse demande) {

        if (demande == null || demande.getId() == null) {
            return;
        }

        if (demande.getStatut() == StatutDemande.ANNULE) {
            return;
        }

        List<TypeTest> tests = demande.getTests();

        if (tests == null || tests.isEmpty()) {
            return;
        }

        List<TypeTest> testsValides = tests.stream()
                .filter(Objects::nonNull)
                .filter(test -> test.getId() != null)
                .toList();

        if (testsValides.isEmpty()) {
            return;
        }

        List<ResultatAnalyse> resultats =
                resultatAnalyseRepository.findByDemandeId(demande.getId());

        // Les lignes documentaires (PDF) ne terminent jamais un test.
        List<ResultatAnalyse> resultatsAvecTest = resultats.stream()
                .filter(resultat -> resultat.getTypeTest() != null)
                .toList();

        boolean tousLesTestsTermines = testsValides.stream()
                .allMatch(test -> resultatsAvecTest.stream().anyMatch(resultat ->
                        Objects.equals(
                                resultat.getTypeTest().getId(),
                                test.getId())
                ));

        if (tousLesTestsTermines) {

            demande.setStatut(StatutDemande.TERMINE);

        } else if (!resultatsAvecTest.isEmpty()) {

            demande.setStatut(
                    StatutDemande.EN_COURS_DE_TRAITEMENT);
        }

        demandeAnalyseRepository.save(demande);
    }

    // =========================================================
    // IDENTIFIANT AUTOMATIQUE
    // =========================================================

    private String genererIdentifiant() {

        long prochainNumero =
                resultatAnalyseRepository.trouverDernierNumeroResultat() + 1;

        String id;

        do {
            id = String.format(
                    Locale.ROOT,
                    "RES-%03d",
                    prochainNumero++
            );
        } while (resultatAnalyseRepository.existsById(id));

        return id;
    }

    // =========================================================
    // CONTRÔLE DU RAPPORT
    // =========================================================

    private void verifierRapportModifiable(RapportAnalyse rapport) {

        if (rapport == null) {
            return;
        }

        StatutRapport statut = rapport.getStatut();

        if (statut == StatutRapport.VALIDE
                || statut == StatutRapport.ARCHIVE) {

            throw new IllegalArgumentException(
                    "Cette opération est impossible : le rapport est validé ou archivé.");
        }
    }

    // =========================================================
    // CALCUL AUTOMATIQUE DE L'ANORMALITÉ
    // =========================================================

    private boolean determinerAnormalite(ResultatAnalyse resultat) {

        if (resultat.getValeur() == null
                || resultat.getValeur().isBlank()) {

            return false;
        }

        String texte = resultat.getValeur()
                .trim()
                .replace(',', '.');

        try {
            double valeur = Double.parseDouble(texte);

            Double min = resultat.getValeurReferenceMin();
            Double max = resultat.getValeurReferenceMax();

            if (min != null && valeur < min) {
                return true;
            }

            if (max != null && valeur > max) {
                return true;
            }

            return false;

        } catch (NumberFormatException exception) {
            return false;
        }
    }
}
