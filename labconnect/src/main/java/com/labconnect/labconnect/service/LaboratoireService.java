
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.Laboratoire;
import com.labconnect.labconnect.entity.PersonnelLaboratoire;
import com.labconnect.labconnect.entity.TypeTest;

import com.labconnect.labconnect.repository.LaboratoireRepository;
import com.labconnect.labconnect.repository.PersonnelLaboratoireRepository;

import jakarta.persistence.EntityManager;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional
public class LaboratoireService {

    private final LaboratoireRepository laboratoireRepository;
    private final PersonnelLaboratoireRepository personnelRepository;
    private final EntityManager entityManager;

    public LaboratoireService(
            LaboratoireRepository laboratoireRepository,
            PersonnelLaboratoireRepository personnelRepository,
            EntityManager entityManager
    ) {
        this.laboratoireRepository = laboratoireRepository;
        this.personnelRepository = personnelRepository;
        this.entityManager = entityManager;
    }

    // =====================================================
    // RECUPERATION
    // =====================================================

    @Transactional(readOnly = true)
    public List<Laboratoire> getTousLesLaboratoires() {
        return laboratoireRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Laboratoire> getLaboratoiresActifs() {
        return laboratoireRepository.findByActifTrue();
    }

    @Transactional(readOnly = true)
    public Laboratoire getLaboratoireParId(String id) {
        return trouverLaboratoire(id);
    }

    // =====================================================
    // TYPES DE TESTS
    // =====================================================

    @Transactional(readOnly = true)
    public List<TypeTest> getTypesTestsDuLaboratoire(String laboratoireId) {
        Laboratoire laboratoire = trouverLaboratoire(laboratoireId);

        return laboratoireRepository.findTypesTestsByLaboratoireId(
                laboratoire.getId()
        );
    }

    // =====================================================
    // CREATION
    // =====================================================

    public Laboratoire creerLaboratoire(Laboratoire donnees) {
        return creerLaboratoireAvecTypesTests(donnees, List.of());
    }

    public Laboratoire creerLaboratoireAvecTypesTests(
            Laboratoire donnees,
            List<String> typesTestsIds
    ) {
        if (donnees == null) {
            throw new IllegalArgumentException(
                    "Les données du laboratoire sont obligatoires."
            );
        }

        String nom = nettoyer(donnees.getNom());

        if (nom == null) {
            throw new IllegalArgumentException(
                    "Le nom du laboratoire est obligatoire."
            );
        }

        if (laboratoireRepository.existsByNomIgnoreCase(nom)) {
            throw new IllegalArgumentException(
                    "Un laboratoire avec ce nom existe déjà."
            );
        }

        Laboratoire laboratoire = new Laboratoire();

        laboratoire.setId(
                "LAB-" + UUID.randomUUID()
                        .toString()
                        .substring(0, 8)
                        .toUpperCase()
        );

        laboratoire.setNom(nom);
        laboratoire.setAdresse(nettoyer(donnees.getAdresse()));
        laboratoire.setVille(nettoyer(donnees.getVille()));
        laboratoire.setTelephone(nettoyer(donnees.getTelephone()));
        laboratoire.setEmail(nettoyer(donnees.getEmail()));
        laboratoire.setAgrement(nettoyer(donnees.getAgrement()));
        laboratoire.setLocalisation(nettoyer(donnees.getLocalisation()));

        laboratoire.setLatitude(donnees.getLatitude());
        laboratoire.setLongitude(donnees.getLongitude());

        // Nouveau laboratoire actif par défaut
        laboratoire.setActif(true);

        laboratoire = laboratoireRepository.save(laboratoire);

        associerTypesTests(laboratoire, typesTestsIds);

        return laboratoireRepository.save(laboratoire);
    }

    // =====================================================
    // MODIFICATION
    // =====================================================

    public Laboratoire modifierLaboratoire(
            String id,
            Laboratoire donnees
    ) {
        if (donnees == null) {
            throw new IllegalArgumentException(
                    "Les données du laboratoire sont obligatoires."
            );
        }

        Laboratoire existant = trouverLaboratoire(id);

        String nom = nettoyer(donnees.getNom());

        if (nom == null) {
            throw new IllegalArgumentException(
                    "Le nom du laboratoire est obligatoire."
            );
        }

        laboratoireRepository.findByNomIgnoreCase(nom)
                .ifPresent(laboratoire -> {
                    if (!laboratoire.getId().equals(existant.getId())) {
                        throw new IllegalArgumentException(
                                "Ce nom de laboratoire est déjà utilisé."
                        );
                    }
                });

        existant.setNom(nom);
        existant.setAdresse(nettoyer(donnees.getAdresse()));
        existant.setVille(nettoyer(donnees.getVille()));
        existant.setTelephone(nettoyer(donnees.getTelephone()));
        existant.setEmail(nettoyer(donnees.getEmail()));
        existant.setAgrement(nettoyer(donnees.getAgrement()));

        if (donnees.getLocalisation() != null) {
            existant.setLocalisation(
                    nettoyer(donnees.getLocalisation())
            );
        }

        // Conserver les anciennes coordonnées si elles ne sont pas envoyées
        if (donnees.getLatitude() != null) {
            existant.setLatitude(donnees.getLatitude());
        }

        if (donnees.getLongitude() != null) {
            existant.setLongitude(donnees.getLongitude());
        }

        return laboratoireRepository.save(existant);
    }

    // =====================================================
    // MODIFICATION AVEC TYPES DE TESTS
    // =====================================================

    public Laboratoire modifierLaboratoireAvecTypesTests(
            String id,
            Laboratoire donnees,
            List<String> typesTestsIds
    ) {
        Laboratoire laboratoire = modifierLaboratoire(id, donnees);

        associerTypesTests(laboratoire, typesTestsIds);

        return laboratoireRepository.save(laboratoire);
    }

    public Laboratoire modifierTypesTests(
            String laboratoireId,
            List<String> typesTestsIds
    ) {
        Laboratoire laboratoire = trouverLaboratoire(laboratoireId);

        associerTypesTests(laboratoire, typesTestsIds);

        return laboratoireRepository.save(laboratoire);
    }

    private void associerTypesTests(
            Laboratoire laboratoire,
            List<String> typesTestsIds
    ) {
        Set<TypeTest> anciensTypes = new LinkedHashSet<>(
                laboratoire.getTypesTests()
        );

        for (TypeTest typeTest : anciensTypes) {
            laboratoire.retirerTypeTest(typeTest);
        }

        if (typesTestsIds == null || typesTestsIds.isEmpty()) {
            return;
        }

        Set<String> identifiants = new LinkedHashSet<>();

        for (String id : typesTestsIds) {
            String identifiant = nettoyer(id);

            if (identifiant == null || !identifiants.add(identifiant)) {
                continue;
            }

            TypeTest typeTest = entityManager.find(
                    TypeTest.class,
                    identifiant
            );

            if (typeTest == null) {
                throw new IllegalArgumentException(
                        "Type d'analyse introuvable : " + identifiant
                );
            }

            laboratoire.ajouterTypeTest(typeTest);
        }
    }

    // =====================================================
    // ACTIVATION / DESACTIVATION
    // =====================================================

    public Laboratoire activerLaboratoire(String id) {
        Laboratoire laboratoire = trouverLaboratoire(id);
        laboratoire.setActif(true);

        return laboratoireRepository.save(laboratoire);
    }

    public Laboratoire desactiverLaboratoire(String id) {
        Laboratoire laboratoire = trouverLaboratoire(id);
        laboratoire.setActif(false);

        return laboratoireRepository.save(laboratoire);
    }

    // =====================================================
    // SUPPRESSION
    // =====================================================

    public void supprimerLaboratoire(String id) {
        Laboratoire laboratoire = trouverLaboratoire(id);

        Set<TypeTest> typesTests = new LinkedHashSet<>(
                laboratoire.getTypesTests()
        );

        for (TypeTest typeTest : typesTests) {
            laboratoire.retirerTypeTest(typeTest);
        }

        Set<PersonnelLaboratoire> personnels =
                new LinkedHashSet<>(laboratoire.getPersonnels());

        for (PersonnelLaboratoire personnel : personnels) {
            personnel.retirerLaboratoire(laboratoire);
        }

        laboratoireRepository.delete(laboratoire);
    }

    // =====================================================
    // PERSONNELS
    // =====================================================

    public Laboratoire affecterPersonnel(
            String laboratoireId,
            String personnelId
    ) {
        Laboratoire laboratoire = trouverLaboratoire(laboratoireId);

        PersonnelLaboratoire personnel =
                personnelRepository.findById(personnelId)
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Personnel de laboratoire introuvable : "
                                        + personnelId
                        ));

        personnel.ajouterLaboratoire(laboratoire);
        personnelRepository.save(personnel);

        return laboratoireRepository.save(laboratoire);
    }

    public Laboratoire retirerPersonnel(
            String laboratoireId,
            String personnelId
    ) {
        Laboratoire laboratoire = trouverLaboratoire(laboratoireId);

        PersonnelLaboratoire personnel =
                personnelRepository.findById(personnelId)
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Personnel de laboratoire introuvable : "
                                        + personnelId
                        ));

        personnel.retirerLaboratoire(laboratoire);
        personnelRepository.save(personnel);

        return laboratoireRepository.save(laboratoire);
    }

    @Transactional(readOnly = true)
    public List<PersonnelLaboratoire> getPersonnelsDuLaboratoire(
            String laboratoireId
    ) {
        trouverLaboratoire(laboratoireId);

        return personnelRepository.findByLaboratoires_Id(laboratoireId);
    }

    // =====================================================
    // UTILITAIRES
    // =====================================================

    private Laboratoire trouverLaboratoire(String id) {
        String identifiant = nettoyer(id);

        if (identifiant == null) {
            throw new IllegalArgumentException(
                    "L'identifiant du laboratoire est obligatoire."
            );
        }

        return laboratoireRepository.findById(identifiant)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Laboratoire introuvable : " + identifiant
                ));
    }

    private String nettoyer(String valeur) {
        if (valeur == null || valeur.isBlank()) {
            return null;
        }

        return valeur.trim();
    }
}
