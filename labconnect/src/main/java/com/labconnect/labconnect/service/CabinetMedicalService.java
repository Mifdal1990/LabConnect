package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.CabinetMedical;
import com.labconnect.labconnect.entity.Medecin;
import com.labconnect.labconnect.entity.Infirmier;

import com.labconnect.labconnect.repository.CabinetMedicalRepository;
import com.labconnect.labconnect.repository.MedecinRepository;
import com.labconnect.labconnect.repository.InfirmierRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class CabinetMedicalService {

    private final CabinetMedicalRepository repository;
    private final MedecinRepository medecinRepository;
    private final InfirmierRepository infirmierRepository;

    public CabinetMedicalService(
            CabinetMedicalRepository repository,
            MedecinRepository medecinRepository,
            InfirmierRepository infirmierRepository) {

        this.repository = repository;
        this.medecinRepository = medecinRepository;
        this.infirmierRepository = infirmierRepository;
    }

    @Transactional(readOnly = true)
    public List<CabinetMedical> obtenirTous() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public CabinetMedical obtenirParId(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Cabinet médical introuvable : " + id));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> obtenirDetails(String id) {

        CabinetMedical cabinet = obtenirParId(id);

        List<Map<String, Object>> medecins =
                medecinRepository.findByCabinetMedical_Id(id)
                        .stream()
                        .map(this::convertirMedecin)
                        .toList();

        List<Map<String, Object>> infirmiers =
                infirmierRepository.findByCabinetMedical_Id(id)
                        .stream()
                        .map(this::convertirInfirmier)
                        .toList();

        Map<String, Object> details = new LinkedHashMap<>();

        details.put("id", cabinet.getId());
        details.put("nom", cabinet.getNom());
        details.put("adresse", cabinet.getAdresse());
        details.put("ville", cabinet.getVille());
        details.put("telephone", cabinet.getTelephone());
        details.put("localisation", cabinet.getLocalisation());
        details.put("latitude", cabinet.getLatitude());
        details.put("longitude", cabinet.getLongitude());
        details.put("medecins", medecins);
        details.put("infirmiers", infirmiers);

        return details;
    }

    private Map<String, Object> convertirMedecin(Medecin medecin) {

        Map<String, Object> resultat = new LinkedHashMap<>();

        resultat.put("id", medecin.getId());
        resultat.put("nom", medecin.getNom());
        resultat.put("prenom", medecin.getPrenom());
        resultat.put("numeroLicence", medecin.getNumeroLicence());
        resultat.put("specialite", medecin.getSpecialite());

        return resultat;
    }

    private Map<String, Object> convertirInfirmier(Infirmier infirmier) {

        Map<String, Object> resultat = new LinkedHashMap<>();

        resultat.put("id", infirmier.getId());
        resultat.put("nom", infirmier.getNom());
        resultat.put("prenom", infirmier.getPrenom());
        resultat.put("matricule", infirmier.getMatricule());

        return resultat;
    }

    @Transactional
    public CabinetMedical creer(CabinetMedical cabinet) {

        valider(cabinet);

        Long numero = repository.obtenirProchainNumero();

        cabinet.setId(String.format("CAB-%03d", numero));

        cabinet.setNom(cabinet.getNom().trim());
        cabinet.setAdresse(cabinet.getAdresse().trim());
        cabinet.setVille(cabinet.getVille().trim());

        cabinet.setTelephone(nettoyer(cabinet.getTelephone()));
        cabinet.setLocalisation(nettoyer(cabinet.getLocalisation()));

        return repository.save(cabinet);
    }

    @Transactional
    public CabinetMedical modifier(String id, CabinetMedical donnees) {

        CabinetMedical existant = obtenirParId(id);

        valider(donnees);

        existant.setNom(donnees.getNom().trim());
        existant.setAdresse(donnees.getAdresse().trim());
        existant.setVille(donnees.getVille().trim());

        existant.setTelephone(nettoyer(donnees.getTelephone()));

        // Ne pas effacer la localisation si le champ n'est pas envoyé.
        if (donnees.getLocalisation() != null) {
            existant.setLocalisation(
                    nettoyer(donnees.getLocalisation())
            );
        }

        // Ne pas effacer les coordonnées GPS si elles ne sont pas envoyées.
        if (donnees.getLatitude() != null) {
            existant.setLatitude(donnees.getLatitude());
        }

        if (donnees.getLongitude() != null) {
            existant.setLongitude(donnees.getLongitude());
        }

        return repository.save(existant);
    }

    @Transactional
    public void supprimer(String id) {

        CabinetMedical cabinet = obtenirParId(id);

        boolean medecinsAssocies =
                medecinRepository.existsByCabinetMedical_Id(id);

        boolean infirmiersAssocies =
                infirmierRepository.existsByCabinetMedical_Id(id);

        if (medecinsAssocies || infirmiersAssocies) {
            throw new IllegalStateException(
                    "Impossible de supprimer ce cabinet : "
                            + "des médecins ou infirmiers y sont encore associés."
            );
        }

        repository.delete(cabinet);
    }

    private String nettoyer(String valeur) {

        if (valeur == null || valeur.isBlank()) {
            return null;
        }

        return valeur.trim();
    }

    private void valider(CabinetMedical cabinet) {

        if (cabinet == null) {
            throw new IllegalArgumentException(
                    "Les données du cabinet sont obligatoires."
            );
        }

        if (cabinet.getNom() == null || cabinet.getNom().isBlank()) {
            throw new IllegalArgumentException(
                    "Le nom du cabinet est obligatoire."
            );
        }

        if (cabinet.getAdresse() == null || cabinet.getAdresse().isBlank()) {
            throw new IllegalArgumentException(
                    "L'adresse du cabinet est obligatoire."
            );
        }

        if (cabinet.getVille() == null || cabinet.getVille().isBlank()) {
            throw new IllegalArgumentException(
                    "La ville du cabinet est obligatoire."
            );
        }

        verifierCoordonnees(
                cabinet.getLatitude(),
                cabinet.getLongitude()
        );
    }

    private void verifierCoordonnees(Double latitude, Double longitude) {

        if ((latitude == null) != (longitude == null)) {
            throw new IllegalArgumentException(
                    "La latitude et la longitude doivent être renseignées ensemble."
            );
        }

        if (latitude != null
                && (latitude < -90 || latitude > 90
                || longitude < -180 || longitude > 180)) {

            throw new IllegalArgumentException(
                    "Les coordonnées GPS sont invalides."
            );
        }
    }
}