
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.CabinetMedical;
import com.labconnect.labconnect.entity.Infirmier;
import com.labconnect.labconnect.repository.CabinetMedicalRepository;
import com.labconnect.labconnect.repository.InfirmierRepository;
import com.labconnect.labconnect.repository.UtilisateurRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class InfirmierService {

    private final InfirmierRepository infirmierRepository;
    private final CabinetMedicalRepository cabinetMedicalRepository;
    private final UtilisateurRepository utilisateurRepository;

    public InfirmierService(
            InfirmierRepository infirmierRepository,
            CabinetMedicalRepository cabinetMedicalRepository,
            UtilisateurRepository utilisateurRepository) {
        this.infirmierRepository = infirmierRepository;
        this.cabinetMedicalRepository = cabinetMedicalRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    // Liste des infirmiers
    @Transactional(readOnly = true)
    public List<Infirmier> getTousLesInfirmiers() {
        return infirmierRepository.findAll();
    }

    // Recherche par identifiant
    @Transactional(readOnly = true)
    public Infirmier getInfirmierParId(String id) {
        if (id == null || id.isBlank()) {
            throw new RuntimeException(
                    "L'identifiant de l'infirmier est obligatoire."
            );
        }

        return infirmierRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Infirmier introuvable avec l'identifiant : " + id
                ));
    }

    // Générer un identifiant qui n'existe pas dans utilisateurs
    private String genererIdInfirmier() {
        int numero = 1;

        while (true) {
            String id = String.format("INF-%03d", numero);

            if (!utilisateurRepository.existsById(id)) {
                return id;
            }

            numero++;
        }
    }

    // Rechercher un cabinet médical
    private CabinetMedical rechercherCabinet(String cabinetId) {
        if (cabinetId == null || cabinetId.isBlank()) {
            return null;
        }

        return cabinetMedicalRepository.findById(cabinetId)
                .orElseThrow(() -> new RuntimeException(
                        "Cabinet médical introuvable : " + cabinetId
                ));
    }

    // Création avec identifiant automatique
    public Infirmier creerInfirmier(Infirmier infirmier) {
        if (infirmier == null) {
            throw new RuntimeException(
                    "Les données de l'infirmier sont obligatoires."
            );
        }

        if (infirmier.getNom() == null || infirmier.getNom().isBlank()) {
            throw new RuntimeException("Le nom est obligatoire.");
        }

        if (infirmier.getPrenom() == null || infirmier.getPrenom().isBlank()) {
            throw new RuntimeException("Le prénom est obligatoire.");
        }

        if (infirmier.getMatricule() == null
                || infirmier.getMatricule().isBlank()) {
            throw new RuntimeException("Le matricule est obligatoire.");
        }

        if (infirmierRepository.existsByMatricule(infirmier.getMatricule())) {
            throw new RuntimeException(
                    "Un infirmier existe déjà avec le matricule : "
                            + infirmier.getMatricule()
            );
        }

        // L'identifiant envoyé par Angular est ignoré.
        infirmier.setId(genererIdInfirmier());
        infirmier.setRole("INFIRMIER");

        // Résoudre la relation avec le cabinet.
        if (infirmier.getCabinetMedical() != null) {
            String cabinetId = infirmier.getCabinetMedical().getId();
            infirmier.setCabinetMedical(rechercherCabinet(cabinetId));
        }

        return infirmierRepository.save(infirmier);
    }

    // Modification
    public Infirmier modifierInfirmier(String id, Infirmier infirmier) {
        if (infirmier == null) {
            throw new RuntimeException(
                    "Les données de modification sont obligatoires."
            );
        }

        Infirmier existant = getInfirmierParId(id);

        if (infirmier.getMatricule() == null
                || infirmier.getMatricule().isBlank()) {
            throw new RuntimeException("Le matricule est obligatoire.");
        }

        if (!infirmier.getMatricule().equals(existant.getMatricule())
                && infirmierRepository.existsByMatricule(
                infirmier.getMatricule())) {
            throw new RuntimeException(
                    "Le matricule " + infirmier.getMatricule()
                            + " est déjà utilisé."
            );
        }

        if (infirmier.getNom() != null) {
            existant.setNom(infirmier.getNom());
        }

        if (infirmier.getPrenom() != null) {
            existant.setPrenom(infirmier.getPrenom());
        }

        existant.setEmail(infirmier.getEmail());
        existant.setTelephone(infirmier.getTelephone());

        if (infirmier.getMotDePasseHash() != null
                && !infirmier.getMotDePasseHash().isBlank()) {
            existant.setMotDePasseHash(infirmier.getMotDePasseHash());
        }

        existant.setActif(infirmier.isActif());
        existant.setRole("INFIRMIER");
        existant.setMatricule(infirmier.getMatricule());

        // Si cabinetMedical est absent ou null, conserver le cabinet actuel.
        if (infirmier.getCabinetMedical() != null) {
            String cabinetId = infirmier.getCabinetMedical().getId();

            if (cabinetId == null || cabinetId.isBlank()) {
                existant.setCabinetMedical(null);
            } else {
                existant.setCabinetMedical(rechercherCabinet(cabinetId));
            }
        }

        return infirmierRepository.save(existant);
    }

    // Activer
    public Infirmier activerInfirmier(String id) {
        Infirmier infirmier = getInfirmierParId(id);
        infirmier.setActif(true);
        return infirmierRepository.save(infirmier);
    }

    // Désactiver
    public Infirmier desactiverInfirmier(String id) {
        Infirmier infirmier = getInfirmierParId(id);
        infirmier.setActif(false);
        return infirmierRepository.save(infirmier);
    }

    // Supprimer
    public void supprimerInfirmier(String id) {
        if (id == null || id.isBlank()
                || !infirmierRepository.existsById(id)) {
            throw new RuntimeException(
                    "Infirmier introuvable avec l'identifiant : " + id
            );
        }

        infirmierRepository.deleteById(id);
    }
}
