
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.Laboratoire;
import com.labconnect.labconnect.entity.PersonnelLaboratoire;
import com.labconnect.labconnect.repository.LaboratoireRepository;
import com.labconnect.labconnect.repository.PersonnelLaboratoireRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@Transactional
public class PersonnelLaboratoireService {

    private final PersonnelLaboratoireRepository repository;
    private final LaboratoireRepository laboratoireRepository;

    private static final Pattern FORMAT_ID =
            Pattern.compile("^PL-(\\d+)$");

    public PersonnelLaboratoireService(
            PersonnelLaboratoireRepository repository,
            LaboratoireRepository laboratoireRepository
    ) {
        this.repository = repository;
        this.laboratoireRepository = laboratoireRepository;
    }

    @Transactional(readOnly = true)
    public List<PersonnelLaboratoire> getTousLesPersonnelsLaboratoire() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public PersonnelLaboratoire getPersonnelLaboratoireParId(String id) {
        return trouver(id);
    }

    private String genererIdentifiantAutomatique() {
        int maximum = 0;

        for (PersonnelLaboratoire personnel : repository.findAll()) {
            if (personnel.getId() == null) {
                continue;
            }

            Matcher matcher = FORMAT_ID.matcher(personnel.getId());

            if (matcher.matches()) {
                int numero = Integer.parseInt(matcher.group(1));
                maximum = Math.max(maximum, numero);
            }
        }

        return String.format("PL-%03d", maximum + 1);
    }

    public PersonnelLaboratoire creerPersonnelLaboratoire(
            PersonnelLaboratoire personnel
    ) {
        if (personnel == null) {
            throw new IllegalArgumentException(
                    "Les données du personnel sont obligatoires."
            );
        }

        String nom = nettoyer(personnel.getNom());
        String prenom = nettoyer(personnel.getPrenom());
        String email = nettoyer(personnel.getEmail());
        String motDePasse = nettoyer(personnel.getMotDePasseHash());

        if (nom == null) {
            throw new IllegalArgumentException("Le nom est obligatoire.");
        }

        if (prenom == null) {
            throw new IllegalArgumentException("Le prénom est obligatoire.");
        }

        if (email == null) {
            throw new IllegalArgumentException(
                    "L'adresse e-mail est obligatoire."
            );
        }

        if (motDePasse == null) {
            throw new IllegalArgumentException(
                    "Le mot de passe est obligatoire."
            );
        }

        if (motDePasse.length() < 8) {
            throw new IllegalArgumentException(
                    "Le mot de passe doit contenir au moins 8 caractères."
            );
        }

        personnel.setId(genererIdentifiantAutomatique());
        personnel.setNom(nom);
        personnel.setPrenom(prenom);
        personnel.setEmail(email);
        personnel.setMotDePasseHash(motDePasse);
        personnel.setRole("PERSONNEL_LABO");
        personnel.setActif(true);

        personnel.setMatriculeLabo(
                nettoyer(personnel.getMatriculeLabo())
        );

        if (personnel.getTelephone() != null) {
            personnel.setTelephone(personnel.getTelephone().trim());
        }

        if (personnel.getSpecialiteAnalyse() != null) {
            personnel.setSpecialiteAnalyse(
                    personnel.getSpecialiteAnalyse().trim()
            );
        }

        // Affectation initiale à plusieurs laboratoires.
        Set<Laboratoire> laboratoires =
                chargerLaboratoires(personnel.getLaboratoires());

        personnel.setLaboratoires(new LinkedHashSet<>());

        for (Laboratoire laboratoire : laboratoires) {
            personnel.ajouterLaboratoire(laboratoire);
        }

        return repository.save(personnel);
    }

    public PersonnelLaboratoire modifierPersonnelLaboratoire(
            String id,
            PersonnelLaboratoire donnees
    ) {
        if (donnees == null) {
            throw new IllegalArgumentException(
                    "Les données du personnel sont obligatoires."
            );
        }

        PersonnelLaboratoire existant = trouver(id);

        String nom = nettoyer(donnees.getNom());
        String prenom = nettoyer(donnees.getPrenom());
        String matricule = nettoyer(donnees.getMatriculeLabo());
        String nouveauMotDePasse =
                nettoyer(donnees.getMotDePasseHash());

        if (nom != null) {
            existant.setNom(nom);
        }

        if (prenom != null) {
            existant.setPrenom(prenom);
        }

        if (donnees.getEmail() != null) {
            existant.setEmail(donnees.getEmail().trim());
        }

        if (donnees.getTelephone() != null) {
            existant.setTelephone(donnees.getTelephone().trim());
        }

        if (matricule != null) {
            existant.setMatriculeLabo(matricule);
        }

        if (donnees.getSpecialiteAnalyse() != null) {
            existant.setSpecialiteAnalyse(
                    donnees.getSpecialiteAnalyse().trim()
            );
        }

        if (nouveauMotDePasse != null) {
            if (nouveauMotDePasse.length() < 8) {
                throw new IllegalArgumentException(
                        "Le mot de passe doit contenir au moins 8 caractères."
                );
            }

            existant.setMotDePasseHash(nouveauMotDePasse);
        }

        existant.setRole("PERSONNEL_LABO");

        // Conserver la gestion de l'état actif/inactif.
        existant.setActif(donnees.isActif());

        // Si le champ laboratoires est fourni,
        // remplacer les affectations existantes.
        if (donnees.getLaboratoires() != null) {
            Set<Laboratoire> nouveauxLaboratoires =
                    chargerLaboratoires(donnees.getLaboratoires());

            for (Laboratoire ancien :
                    new LinkedHashSet<>(existant.getLaboratoires())) {
                existant.retirerLaboratoire(ancien);
            }

            for (Laboratoire nouveau : nouveauxLaboratoires) {
                existant.ajouterLaboratoire(nouveau);
            }
        }

        return repository.save(existant);
    }

    public PersonnelLaboratoire activerPersonnelLaboratoire(String id) {
        PersonnelLaboratoire personnel = trouver(id);
        personnel.setActif(true);
        return repository.save(personnel);
    }

    public PersonnelLaboratoire desactiverPersonnelLaboratoire(String id) {
        PersonnelLaboratoire personnel = trouver(id);
        personnel.setActif(false);
        return repository.save(personnel);
    }

    public void supprimerPersonnelLaboratoire(String id) {
        PersonnelLaboratoire personnel = trouver(id);

        // Supprimer d'abord les associations avec les laboratoires.
        for (Laboratoire laboratoire :
                new LinkedHashSet<>(personnel.getLaboratoires())) {
            personnel.retirerLaboratoire(laboratoire);
        }

        repository.delete(personnel);
    }

    @Transactional(readOnly = true)
    public Set<Laboratoire> getLaboratoiresDuPersonnel(
            String personnelId
    ) {
        PersonnelLaboratoire personnel = trouver(personnelId);

        return new LinkedHashSet<>(personnel.getLaboratoires());
    }

    @Transactional(readOnly = true)
    public boolean estAffecteAuLaboratoire(
            String personnelId,
            String laboratoireId
    ) {
        PersonnelLaboratoire personnel = trouver(personnelId);

        return personnel.getLaboratoires().stream()
                .anyMatch(laboratoire ->
                        laboratoire.getId().equals(laboratoireId)
                );
    }

    private Set<Laboratoire> chargerLaboratoires(
            Set<Laboratoire> laboratoiresRecus
    ) {
        Set<Laboratoire> resultat = new LinkedHashSet<>();

        if (laboratoiresRecus == null) {
            return resultat;
        }

        Set<String> ids = laboratoiresRecus.stream()
                .filter(l -> l != null)
                .map(Laboratoire::getId)
                .filter(id -> id != null && !id.isBlank())
                .collect(Collectors.toCollection(LinkedHashSet::new));

        for (String laboratoireId : ids) {
            Laboratoire laboratoire =
                    laboratoireRepository.findById(laboratoireId)
                            .orElseThrow(() -> new IllegalArgumentException(
                                    "Laboratoire introuvable : " + laboratoireId
                            ));

            if (!laboratoire.isActif()) {
                throw new IllegalArgumentException(
                        "Le laboratoire " + laboratoire.getNom()
                                + " est désactivé."
                );
            }

            resultat.add(laboratoire);
        }

        return resultat;
    }

    private PersonnelLaboratoire trouver(String id) {
        String identifiant = nettoyer(id);

        if (identifiant == null) {
            throw new IllegalArgumentException(
                    "L'identifiant du personnel est obligatoire."
            );
        }

        return repository.findById(identifiant)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Personnel de laboratoire introuvable : " + identifiant
                ));
    }

    private String nettoyer(String valeur) {
        if (valeur == null || valeur.isBlank()) {
            return null;
        }

        return valeur.trim();
    }
}
