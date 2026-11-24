
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.CabinetMedical;
import com.labconnect.labconnect.entity.Medecin;
import com.labconnect.labconnect.repository.CabinetMedicalRepository;
import com.labconnect.labconnect.repository.MedecinRepository;
import com.labconnect.labconnect.repository.UtilisateurRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class MedecinService {

    private final MedecinRepository medecinRepository;
    private final CabinetMedicalRepository cabinetMedicalRepository;
    private final UtilisateurRepository utilisateurRepository;

    public MedecinService(
            MedecinRepository medecinRepository,
            CabinetMedicalRepository cabinetMedicalRepository,
            UtilisateurRepository utilisateurRepository) {

        this.medecinRepository = medecinRepository;
        this.cabinetMedicalRepository = cabinetMedicalRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    // Récupérer tous les médecins
    @Transactional(readOnly = true)
    public List<Medecin> getTousLesMedecins() {
        return medecinRepository.findAll();
    }

    // Récupérer un médecin par son identifiant
    @Transactional(readOnly = true)
    public Medecin getMedecinParId(String id) {
        if (id == null || id.isBlank()) {
            throw new RuntimeException(
                    "L'identifiant du médecin est obligatoire."
            );
        }

        return medecinRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Médecin introuvable : " + id
                        )
                );
    }

    // Générer un identifiant absent de toute la table utilisateurs
    private String genererIdMedecin() {
        int numero = 1;

        while (true) {
            String id = String.format("MED-%03d", numero);

            // Vérifier la clé primaire commune à tous les utilisateurs.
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
                .orElseThrow(() ->
                        new RuntimeException(
                                "Cabinet médical introuvable : " + cabinetId
                        )
                );
    }

    // Créer un médecin avec identifiant automatique
    public Medecin creerMedecin(Medecin medecin) {
        if (medecin == null) {
            throw new RuntimeException(
                    "Les données du médecin sont obligatoires."
            );
        }

        if (medecin.getNom() == null
                || medecin.getNom().isBlank()) {
            throw new RuntimeException(
                    "Le nom du médecin est obligatoire."
            );
        }

        if (medecin.getPrenom() == null
                || medecin.getPrenom().isBlank()) {
            throw new RuntimeException(
                    "Le prénom du médecin est obligatoire."
            );
        }

        // Toujours générer l'identifiant côté serveur.
        // L'identifiant envoyé par Angular est ignoré.
        medecin.setId(genererIdMedecin());

        // Résoudre la relation avec le cabinet médical.
        if (medecin.getCabinetMedical() != null) {
            String cabinetId = medecin.getCabinetMedical().getId();

            medecin.setCabinetMedical(
                    rechercherCabinet(cabinetId)
            );
        }

        return medecinRepository.save(medecin);
    }

    // Modifier un médecin
    public Medecin modifierMedecin(String id, Medecin medecin) {
        if (medecin == null) {
            throw new RuntimeException(
                    "Les données du médecin sont obligatoires."
            );
        }

        Medecin medecinExistant = getMedecinParId(id);

        if (medecin.getNom() != null
                && !medecin.getNom().isBlank()) {
            medecinExistant.setNom(medecin.getNom());
        }

        if (medecin.getPrenom() != null
                && !medecin.getPrenom().isBlank()) {
            medecinExistant.setPrenom(medecin.getPrenom());
        }

        if (medecin.getEmail() != null) {
            medecinExistant.setEmail(medecin.getEmail());
        }

        if (medecin.getTelephone() != null) {
            medecinExistant.setTelephone(medecin.getTelephone());
        }

        if (medecin.getMotDePasseHash() != null
                && !medecin.getMotDePasseHash().isBlank()) {
            medecinExistant.setMotDePasseHash(
                    medecin.getMotDePasseHash()
            );
        }

        medecinExistant.setActif(medecin.isActif());

        if (medecin.getNumeroLicence() != null) {
            medecinExistant.setNumeroLicence(
                    medecin.getNumeroLicence()
            );
        }

        if (medecin.getSpecialite() != null) {
            medecinExistant.setSpecialite(
                    medecin.getSpecialite()
            );
        }

        // Conserver le cabinet actuel si la relation est absente.
        // Si un cabinet avec un id vide est envoyé, retirer l'affectation.
        if (medecin.getCabinetMedical() != null) {
            String cabinetId = medecin.getCabinetMedical().getId();

            if (cabinetId == null || cabinetId.isBlank()) {
                medecinExistant.setCabinetMedical(null);
            } else {
                medecinExistant.setCabinetMedical(
                        rechercherCabinet(cabinetId)
                );
            }
        }

        return medecinRepository.save(medecinExistant);
    }

    // Activer un médecin
    public Medecin activerMedecin(String id) {
        Medecin medecin = getMedecinParId(id);
        medecin.setActif(true);
        return medecinRepository.save(medecin);
    }

    // Désactiver un médecin
    public Medecin desactiverMedecin(String id) {
        Medecin medecin = getMedecinParId(id);
        medecin.setActif(false);
        return medecinRepository.save(medecin);
    }

    // Supprimer un médecin
    public void supprimerMedecin(String id) {
        if (id == null || id.isBlank()
                || !medecinRepository.existsById(id)) {
            throw new RuntimeException(
                    "Médecin introuvable : " + id
            );
        }

        medecinRepository.deleteById(id);
    }
}
