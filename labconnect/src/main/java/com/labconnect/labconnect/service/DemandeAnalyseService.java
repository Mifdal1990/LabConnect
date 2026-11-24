
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.DemandeAnalyse;
import com.labconnect.labconnect.entity.Laboratoire;
import com.labconnect.labconnect.entity.Medecin;
import com.labconnect.labconnect.entity.Patient;
import com.labconnect.labconnect.entity.PersonnelLaboratoire;
import com.labconnect.labconnect.entity.StatutDemande;
import com.labconnect.labconnect.entity.TypeTest;

import com.labconnect.labconnect.repository.DemandeAnalyseRepository;
import com.labconnect.labconnect.repository.LaboratoireRepository;
import com.labconnect.labconnect.repository.MedecinRepository;
import com.labconnect.labconnect.repository.PatientRepository;
import com.labconnect.labconnect.repository.PersonnelLaboratoireRepository;
import com.labconnect.labconnect.repository.TypeTestRepository;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.Year;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@Transactional
public class DemandeAnalyseService {

    private final DemandeAnalyseRepository demandeAnalyseRepository;
    private final PatientRepository patientRepository;
    private final MedecinRepository medecinRepository;
    private final TypeTestRepository typeTestRepository;
    private final LaboratoireRepository laboratoireRepository;
    private final PersonnelLaboratoireRepository personnelLaboratoireRepository;
    private final AccesCabinetService accesCabinetService;

    public DemandeAnalyseService(
            DemandeAnalyseRepository demandeAnalyseRepository,
            PatientRepository patientRepository,
            MedecinRepository medecinRepository,
            TypeTestRepository typeTestRepository,
            LaboratoireRepository laboratoireRepository,
            PersonnelLaboratoireRepository personnelLaboratoireRepository,
            AccesCabinetService accesCabinetService
    ) {
        this.demandeAnalyseRepository = demandeAnalyseRepository;
        this.patientRepository = patientRepository;
        this.medecinRepository = medecinRepository;
        this.typeTestRepository = typeTestRepository;
        this.laboratoireRepository = laboratoireRepository;
        this.personnelLaboratoireRepository = personnelLaboratoireRepository;
        this.accesCabinetService = accesCabinetService;
    }

    // =========================================================
    // IDENTIFICATION DU PERSONNEL DE LABORATOIRE
    // =========================================================

    private boolean estPersonnelLaboratoire(HttpSession session) {

        String role = accesCabinetService.obtenirRoleUtilisateurConnecte(session);

        return "PERSONNEL_LABORATOIRE".equals(role)
                || "PERSONNEL_LABO".equals(role);
    }

    private PersonnelLaboratoire obtenirPersonnelConnecte(HttpSession session) {

        if (session == null || session.getAttribute("AUTH_USER_ID") == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Session expirée. Veuillez vous reconnecter."
            );
        }

        String personnelId = session.getAttribute("AUTH_USER_ID").toString().trim();

        if (personnelId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Identifiant du personnel introuvable."
            );
        }

        return personnelLaboratoireRepository.findById(personnelId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Profil du personnel de laboratoire introuvable."
                ));
    }

    // =========================================================
    // VÉRIFICATION DU LABORATOIRE DU PERSONNEL
    // =========================================================


    private void verifierAccesLaboratoirePersonnel(
            DemandeAnalyse demande,
            HttpSession session) {

        if (demande == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Demande introuvable."
            );
        }

        PersonnelLaboratoire personnel = obtenirPersonnelConnecte(session);

        if (demande.getLaboratoire() == null
                || demande.getLaboratoire().getId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Cette demande n'est associée à aucun laboratoire."
            );
        }

        String laboratoireDemandeId =
                demande.getLaboratoire().getId().trim();

        boolean laboratoireAutorise =
                personnelLaboratoireRepository.existsByIdAndLaboratoires_Id(
                        personnel.getId(),
                        laboratoireDemandeId
                );

        if (!laboratoireAutorise) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Vous n'êtes pas affecté au laboratoire responsable de cette demande."
            );
        }
    }


    // =========================================================
    // VÉRIFICATION D'ACCÈS SELON LE RÔLE
    // =========================================================

    private void verifierAccesDemandeSelonRole(
            DemandeAnalyse demande,
            HttpSession session
    ) {

        if (estPersonnelLaboratoire(session)) {

            verifierAccesLaboratoirePersonnel(demande, session);
            return;
        }

        // Conservation des contrôles existants médecin / infirmier / admin.
        accesCabinetService.verifierAccesDemande(demande, session);
    }

    // =========================================================
    // RÉCUPÉRATION DE TOUTES LES DEMANDES
    // =========================================================

    @Transactional(readOnly = true)
    public List<DemandeAnalyse> getToutesLesDemandes(HttpSession session) {

        // PERSONNEL DE LABORATOIRE :
        // uniquement les demandes de ses laboratoires affectés.
        if (estPersonnelLaboratoire(session)) {

            List<DemandeAnalyse> demandes =
                    obtenirDemandesPersonnelLaboratoire(session);

            for (DemandeAnalyse demande : demandes) {
                initialiserRelations(demande);
            }

            return demandes;
        }

        String medecinId =
                accesCabinetService.obtenirMedecinIdConnecte(session);

        String cabinetId =
                accesCabinetService.obtenirCabinetIdInfirmier(session);

        List<DemandeAnalyse> demandes =
                demandeAnalyseRepository.findAll();

        // MEDECIN : uniquement ses propres demandes.
        if (medecinId != null) {

            demandes = demandes.stream()
                    .filter(d -> d.getMedecin() != null
                            && medecinId.equals(d.getMedecin().getId()))
                    .toList();
        }

        // INFIRMIER : demandes des médecins de son cabinet.
        else if (cabinetId != null) {

            demandes = demandes.stream()
                    .filter(d -> d.getMedecin() != null
                            && d.getMedecin().getCabinetMedical() != null
                            && cabinetId.equals(
                            d.getMedecin()
                                    .getCabinetMedical()
                                    .getId()
                    ))
                    .toList();
        }

        // Initialisation des relations nécessaires à l'affichage.
        for (DemandeAnalyse demande : demandes) {
            initialiserRelations(demande);
        }

        return demandes;
    }

    private List<DemandeAnalyse> obtenirDemandesPersonnelLaboratoire(
            HttpSession session
    ) {

        // Vérifier que le personnel connecté existe.
        PersonnelLaboratoire personnel = obtenirPersonnelConnecte(session);

        // Récupérer directement ses demandes depuis PostgreSQL.
        List<DemandeAnalyse> demandes =
                demandeAnalyseRepository.findDemandesByPersonnelLaboratoireId(
                        personnel.getId()
                );

        // Initialiser les relations nécessaires à l'affichage.
        for (DemandeAnalyse demande : demandes) {
            initialiserRelations(demande);
        }

        return demandes;
    }

    // =========================================================
    // GÉNÉRATION DE L'IDENTIFIANT
    // =========================================================

    private String genererIdentifiant() {

        int numero = 1;

        Pattern pattern = Pattern.compile("^DEM-(\\d+)$");

        for (DemandeAnalyse demande : demandeAnalyseRepository.findAll()) {

            String id = demande.getId();

            if (id == null) {
                continue;
            }

            Matcher matcher = pattern.matcher(id);

            if (matcher.matches()) {
                try {
                    numero = Math.max(
                            numero,
                            Integer.parseInt(matcher.group(1)) + 1
                    );
                } catch (NumberFormatException ignored) {
                    // Ignorer les identifiants dont le numéro est invalide.
                }
            }
        }

        String nouvelId;

        do {
            nouvelId = String.format("DEM-%03d", numero++);
        } while (demandeAnalyseRepository.existsById(nouvelId));

        return nouvelId;
    }

    // =========================================================
    // GÉNÉRATION DE LA RÉFÉRENCE
    // =========================================================

    private String genererReference() {

        int annee = Year.now().getValue();
        int numero = 1;

        Pattern pattern = Pattern.compile(
                "^ANA-" + annee + "-(\\d+)$"
        );

        for (DemandeAnalyse demande : demandeAnalyseRepository.findAll()) {

            String reference = demande.getReference();

            if (reference == null) {
                continue;
            }

            Matcher matcher = pattern.matcher(reference);

            if (matcher.matches()) {
                try {
                    numero = Math.max(
                            numero,
                            Integer.parseInt(matcher.group(1)) + 1
                    );
                } catch (NumberFormatException ignored) {
                    // Ignorer les références dont le numéro est invalide.
                }
            }
        }

        String nouvelleReference;

        do {
            nouvelleReference = String.format(
                    "ANA-%d-%03d",
                    annee,
                    numero++
            );
        } while (
                demandeAnalyseRepository.existsByReference(nouvelleReference)
        );

        return nouvelleReference;
    }

    // =========================================================
    // RÉCUPÉRATION D'UNE DEMANDE PAR IDENTIFIANT
    // =========================================================

    @Transactional(readOnly = true)
    public DemandeAnalyse getDemandeParId(
            String id,
            HttpSession session
    ) {

        DemandeAnalyse demande = demandeAnalyseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Demande introuvable : " + id
                ));

        verifierAccesDemandeSelonRole(demande, session);

        initialiserRelations(demande);

        return demande;
    }

    // =========================================================
    // RÉCUPÉRATION D'UNE DEMANDE PAR RÉFÉRENCE
    // =========================================================

    @Transactional(readOnly = true)
    public DemandeAnalyse getDemandeParReference(
            String reference,
            HttpSession session
    ) {

        DemandeAnalyse demande = demandeAnalyseRepository
                .findByReference(reference)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Demande introuvable avec la référence : " + reference
                ));

        verifierAccesDemandeSelonRole(demande, session);

        initialiserRelations(demande);

        return demande;
    }

    // =========================================================
    // INITIALISATION DES RELATIONS
    // =========================================================

    private void initialiserRelations(DemandeAnalyse demande) {

        if (demande.getEchantillons() != null) {
            demande.getEchantillons().size();
        }

        if (demande.getTests() != null) {
            demande.getTests().size();
        }

        if (demande.getPatient() != null) {
            demande.getPatient().getId();
        }

        if (demande.getMedecin() != null) {

            demande.getMedecin().getId();

            if (demande.getMedecin().getCabinetMedical() != null) {
                demande.getMedecin()
                        .getCabinetMedical()
                        .getId();
            }
        }

        // Le laboratoire reste facultatif pour les anciennes demandes.
        if (demande.getLaboratoire() != null) {

            demande.getLaboratoire().getId();
            demande.getLaboratoire().getNom();

            if (demande.getLaboratoire().getTypesTests() != null) {
                demande.getLaboratoire().getTypesTests().size();
            }
        }
    }

    // =========================================================
    // RÉCUPÉRATION D'UN LABORATOIRE
    // =========================================================

    private Laboratoire obtenirLaboratoire(String laboratoireId) {

        if (laboratoireId == null || laboratoireId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le laboratoire est obligatoire."
            );
        }

        return laboratoireRepository.findById(laboratoireId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Laboratoire introuvable : " + laboratoireId
                ));
    }

    // =========================================================
    // VÉRIFICATION DES TESTS PROPOSÉS PAR LE LABORATOIRE
    // =========================================================

    private void verifierTestsDuLaboratoire(
            List<TypeTest> tests,
            Laboratoire laboratoire
    ) {

        if (laboratoire == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le laboratoire est obligatoire."
            );
        }

        if (tests == null || tests.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Au moins un type de test est obligatoire."
            );
        }

        if (laboratoire.getTypesTests() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Aucun type de test n'est associé à ce laboratoire."
            );
        }

        laboratoire.getTypesTests().size();

        for (TypeTest test : tests) {

            if (test == null || test.getId() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Un type de test possède un identifiant invalide."
                );
            }

            boolean disponible = laboratoire.getTypesTests()
                    .stream()
                    .anyMatch(typeDisponible ->
                            typeDisponible != null
                                    && test.getId().equals(
                                    typeDisponible.getId()
                            )
                    );

            if (!disponible) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Le type de test " + test.getId()
                                + " n'est pas proposé par le laboratoire "
                                + laboratoire.getNom() + "."
                );
            }
        }
    }

    // =========================================================
    // CRÉATION D'UNE DEMANDE
    // =========================================================

    public DemandeAnalyse creerDemande(
            DemandeAnalyse demande,
            HttpSession session
    ) {

        if (demande == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Les données de la demande sont obligatoires."
            );
        }

        if (demande.getPatient() == null
                || demande.getPatient().getId() == null
                || demande.getPatient().getId().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le patient est obligatoire."
            );
        }

        if (demande.getMedecin() == null
                || demande.getMedecin().getId() == null
                || demande.getMedecin().getId().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le médecin est obligatoire."
            );
        }

        if (demande.getTests() == null || demande.getTests().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Au moins un type de test est obligatoire."
            );
        }

        if (demande.getLaboratoire() == null
                || demande.getLaboratoire().getId() == null
                || demande.getLaboratoire().getId().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Veuillez sélectionner un laboratoire."
            );
        }

        Patient patient = patientRepository
                .findById(demande.getPatient().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Patient introuvable : "
                                + demande.getPatient().getId()
                ));

        Medecin medecin = medecinRepository
                .findById(demande.getMedecin().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Médecin introuvable : "
                                + demande.getMedecin().getId()
                ));

        accesCabinetService.verifierCabinetMedecin(medecin, session);

        Laboratoire laboratoire = obtenirLaboratoire(
                demande.getLaboratoire().getId()
        );

        List<TypeTest> testsValides = demande.getTests()
                .stream()
                .map(test -> {

                    if (test == null
                            || test.getId() == null
                            || test.getId().isBlank()) {

                        throw new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Un type de test possède un identifiant invalide."
                        );
                    }

                    return typeTestRepository.findById(test.getId())
                            .orElseThrow(() -> new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Type de test introuvable : "
                                            + test.getId()
                            ));
                })
                .distinct()
                .toList();

        verifierTestsDuLaboratoire(testsValides, laboratoire);

        demande.setId(genererIdentifiant());
        demande.setReference(genererReference());

        demande.setPatient(patient);
        demande.setMedecin(medecin);
        demande.setLaboratoire(laboratoire);
        demande.setTests(testsValides);

        demande.setDateCreation(LocalDateTime.now());
        demande.setStatut(StatutDemande.EN_ATTENTE);

        return demandeAnalyseRepository.save(demande);
    }

    // =========================================================
    // MODIFICATION D'UNE DEMANDE
    // =========================================================

    public DemandeAnalyse modifierDemande(
            String id,
            DemandeAnalyse nouvelleDemande,
            HttpSession session
    ) {

        DemandeAnalyse demandeExistante = getDemandeParId(id, session);

        if (nouvelleDemande == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Les données de modification sont obligatoires."
            );
        }

        demandeExistante.setRemarques(nouvelleDemande.getRemarques());

        if (nouvelleDemande.getPatient() != null
                && nouvelleDemande.getPatient().getId() != null) {

            Patient patient = patientRepository
                    .findById(nouvelleDemande.getPatient().getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Patient introuvable : "
                                    + nouvelleDemande.getPatient().getId()
                    ));

            demandeExistante.setPatient(patient);
        }

        if (nouvelleDemande.getMedecin() != null
                && nouvelleDemande.getMedecin().getId() != null) {

            Medecin medecin = medecinRepository
                    .findById(nouvelleDemande.getMedecin().getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Médecin introuvable : "
                                    + nouvelleDemande.getMedecin().getId()
                    ));

            accesCabinetService.verifierCabinetMedecin(medecin, session);

            demandeExistante.setMedecin(medecin);
        }

        Laboratoire laboratoireEffectif = demandeExistante.getLaboratoire();

        if (nouvelleDemande.getLaboratoire() != null) {

            String laboratoireId =
                    nouvelleDemande.getLaboratoire().getId();

            if (laboratoireId == null || laboratoireId.isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Identifiant du laboratoire invalide."
                );
            }

            laboratoireEffectif = obtenirLaboratoire(laboratoireId);
        }

        List<TypeTest> testsEffectifs = demandeExistante.getTests();

        if (nouvelleDemande.getTests() != null
                && !nouvelleDemande.getTests().isEmpty()) {

            List<TypeTest> testsValides = nouvelleDemande.getTests()
                    .stream()
                    .map(test -> {

                        if (test == null
                                || test.getId() == null
                                || test.getId().isBlank()) {

                            throw new ResponseStatusException(
                                    HttpStatus.BAD_REQUEST,
                                    "Type de test invalide."
                            );
                        }

                        return typeTestRepository.findById(test.getId())
                                .orElseThrow(() -> new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Type de test introuvable : "
                                                + test.getId()
                                ));
                    })
                    .distinct()
                    .toList();

            testsEffectifs = testsValides;
        }

        if (laboratoireEffectif != null) {
            verifierTestsDuLaboratoire(
                    testsEffectifs,
                    laboratoireEffectif
            );
        }

        if (nouvelleDemande.getLaboratoire() != null) {
            demandeExistante.setLaboratoire(laboratoireEffectif);
        }

        if (nouvelleDemande.getTests() != null
                && !nouvelleDemande.getTests().isEmpty()) {

            demandeExistante.setTests(testsEffectifs);
        }

        return demandeAnalyseRepository.save(demandeExistante);
    }

    // =========================================================
    // AJOUT D'UN TEST À UNE DEMANDE
    // =========================================================

    public DemandeAnalyse ajouterTest(
            String demandeId,
            String typeTestId,
            HttpSession session
    ) {

        if (typeTestId == null || typeTestId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "L'identifiant du type de test est obligatoire."
            );
        }

        DemandeAnalyse demande = getDemandeParId(demandeId, session);

        TypeTest typeTest = typeTestRepository.findById(typeTestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Type de test introuvable : " + typeTestId
                ));

        if (demande.getLaboratoire() != null) {
            verifierTestsDuLaboratoire(
                    List.of(typeTest),
                    demande.getLaboratoire()
            );
        }

        demande.ajouterTest(typeTest);

        return demandeAnalyseRepository.save(demande);
    }

    // =========================================================
    // CHANGEMENT DU STATUT
    // =========================================================

    public DemandeAnalyse changerStatut(
            String id,
            StatutDemande nouveauStatut,
            HttpSession session
    ) {

        if (nouveauStatut == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le nouveau statut est obligatoire."
            );
        }

        DemandeAnalyse demande = getDemandeParId(id, session);

        demande.changerStatut(nouveauStatut);

        return demandeAnalyseRepository.save(demande);
    }

    // =========================================================
    // SUPPRESSION D'UNE DEMANDE
    // =========================================================

    public void supprimerDemande(
            String id,
            HttpSession session
    ) {

        DemandeAnalyse demande = getDemandeParId(id, session);

        demandeAnalyseRepository.delete(demande);
    }

    // =========================================================
    // DÉMARRAGE DU TRAITEMENT
    // =========================================================

    public DemandeAnalyse demarrerTraitement(
            String id,
            HttpSession session
    ) {

        DemandeAnalyse demande = getDemandeParId(id, session);

        if (demande.getStatut() == StatutDemande.ANNULE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Impossible de démarrer une demande annulée."
            );
        }

        if (demande.getStatut() == StatutDemande.TERMINE) {
            return demande;
        }

        demande.setStatut(
                StatutDemande.EN_COURS_DE_TRAITEMENT
        );

        return demandeAnalyseRepository.save(demande);
    }
}
