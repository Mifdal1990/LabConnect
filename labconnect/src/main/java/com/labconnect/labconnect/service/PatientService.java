package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.CabinetMedical;
import com.labconnect.labconnect.entity.Patient;
import com.labconnect.labconnect.repository.CabinetMedicalRepository;
import com.labconnect.labconnect.repository.PatientRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional
public class PatientService {

    private final PatientRepository patientRepository;
    private final CabinetMedicalRepository cabinetMedicalRepository;

    public PatientService(
            PatientRepository patientRepository,
            CabinetMedicalRepository cabinetMedicalRepository
    ) {
        this.patientRepository = patientRepository;
        this.cabinetMedicalRepository = cabinetMedicalRepository;
    }

    @Transactional(readOnly = true)
    public List<Patient> getTousLesPatients() {
        return patientRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Patient> getPatientsParCabinet(String cabinetId) {
        return patientRepository.findByCabinetId(cabinetId);
    }

    @Transactional(readOnly = true)
    public Patient getPatientParId(String id) {
        return patientRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Patient introuvable : " + id));
    }

    public Patient ajouterPatient(Patient patient) {
        if (patient == null) {
            throw new IllegalArgumentException("Les données du patient sont obligatoires.");
        }
        if (patient.getNom() == null || patient.getNom().isBlank()) {
            throw new IllegalArgumentException("Le nom du patient est obligatoire.");
        }
        if (patient.getPrenom() == null || patient.getPrenom().isBlank()) {
            throw new IllegalArgumentException("Le prénom du patient est obligatoire.");
        }

        Set<CabinetMedical> cabinetsCibles = extraireCabinetsCibles(patient);

        // Si un patient avec le même CIN existe déjà, on le rattache au cabinet au lieu de créer un doublon
        if (patient.getCin() != null && !patient.getCin().isBlank()) {
            String cinNormalise = patient.getCin().trim();
            var existantOpt = patientRepository.findByCinIgnoreCase(cinNormalise);
            if (existantOpt.isPresent()) {
                Patient existant = existantOpt.get();
                if (existant.getCabinetsMedicaux() == null) {
                    existant.setCabinetsMedicaux(new LinkedHashSet<>());
                }
                existant.getCabinetsMedicaux().addAll(cabinetsCibles);
                if (!cabinetsCibles.isEmpty()) {
                    existant.setCabinetMedical(cabinetsCibles.iterator().next());
                }
                return patientRepository.save(existant);
            }
            patient.setCin(cinNormalise.toUpperCase());
        }

        if (patient.getId() == null || patient.getId().isBlank()) {
            String suffixe = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            patient.setId("PAT-" + suffixe);
        }

        patient.setNom(patient.getNom().trim());
        patient.setPrenom(patient.getPrenom().trim());
        patient.setCabinetsMedicaux(cabinetsCibles);
        if (!cabinetsCibles.isEmpty()) {
            patient.setCabinetMedical(cabinetsCibles.iterator().next());
        }

        return patientRepository.save(patient);
    }

    public Patient modifierPatient(String id, Patient donnees) {
        Patient existant = getPatientParId(id);

        if (donnees.getNom() == null || donnees.getNom().isBlank()) {
            throw new IllegalArgumentException("Le nom du patient est obligatoire.");
        }
        if (donnees.getPrenom() == null || donnees.getPrenom().isBlank()) {
            throw new IllegalArgumentException("Le prénom du patient est obligatoire.");
        }

        existant.setNom(donnees.getNom().trim());
        existant.setPrenom(donnees.getPrenom().trim());
        existant.setCin(donnees.getCin() != null ? donnees.getCin().trim().toUpperCase() : null);
        existant.setDateNaissance(donnees.getDateNaissance());
        existant.setGenre(donnees.getGenre());
        existant.setNumSecuriteSociale(donnees.getNumSecuriteSociale());
        existant.setMutuelle(donnees.getMutuelle());
        existant.setTelephone(donnees.getTelephone());
        existant.setEmail(donnees.getEmail());
        existant.setAdresse(donnees.getAdresse());
        existant.setVille(donnees.getVille());
        existant.setPoids(donnees.getPoids());
        existant.setTaille(donnees.getTaille());
        existant.setGroupeSanguin(donnees.getGroupeSanguin());
        existant.setAllergies(donnees.getAllergies());

        Set<CabinetMedical> cabinetsCibles = extraireCabinetsCibles(donnees);
        if (!cabinetsCibles.isEmpty()) {
            Set<CabinetMedical> fusion = existant.getCabinetsMedicaux() != null
                    ? new LinkedHashSet<>(existant.getCabinetsMedicaux())
                    : new LinkedHashSet<>();
            fusion.addAll(cabinetsCibles);
            existant.setCabinetsMedicaux(fusion);
            existant.setCabinetMedical(cabinetsCibles.iterator().next());
        }

        return patientRepository.save(existant);
    }

    public void supprimerPatient(String id) {
        Patient existant = getPatientParId(id);
        patientRepository.delete(existant);
    }

    private Set<CabinetMedical> extraireCabinetsCibles(Patient source) {
        Set<CabinetMedical> resultat = new LinkedHashSet<>();
        if (source == null) return resultat;

        if (source.getCabinetsMedicaux() != null) {
            for (CabinetMedical c : source.getCabinetsMedicaux()) {
                if (c != null && c.getId() != null && !c.getId().isBlank()) {
                    resultat.add(chargerCabinet(c.getId().trim()));
                }
            }
        }

        if (source.getCabinetMedical() != null
                && source.getCabinetMedical().getId() != null
                && !source.getCabinetMedical().getId().isBlank()) {
            resultat.add(chargerCabinet(source.getCabinetMedical().getId().trim()));
        }

        return resultat;
    }

    private CabinetMedical chargerCabinet(String id) {
        return cabinetMedicalRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Cabinet médical introuvable : " + id));
    }
}