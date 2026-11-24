
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.DemandeAnalyse;
import com.labconnect.labconnect.entity.Echantillon;
import com.labconnect.labconnect.entity.StatutDemande;
import com.labconnect.labconnect.entity.StatutEchantillon;

import com.labconnect.labconnect.repository.DemandeAnalyseRepository;
import com.labconnect.labconnect.repository.EchantillonRepository;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class EchantillonService {

    private final EchantillonRepository echantillonRepository;
    private final DemandeAnalyseRepository demandeAnalyseRepository;
    private final AccesCabinetService accesCabinetService;

    public EchantillonService(
            EchantillonRepository echantillonRepository,
            DemandeAnalyseRepository demandeAnalyseRepository,
            AccesCabinetService accesCabinetService
    ) {
        this.echantillonRepository = echantillonRepository;
        this.demandeAnalyseRepository = demandeAnalyseRepository;
        this.accesCabinetService = accesCabinetService;
    }

    // =====================================================
    // DEMANDES DISPONIBLES POUR LA CREATION D'UN ECHANTILLON
    // =====================================================

    @Transactional(readOnly = true)
    public List<DemandeAnalyse> getDemandesPourCreationEchantillon(
            HttpSession session
    ) {

        String role = accesCabinetService
                .obtenirRoleUtilisateurConnecte(session);

        System.out.println("\n========== DIAGNOSTIC ECHANTILLONS ==========");
        System.out.println("ROLE CONNECTE : " + role);

        // ADMIN : toutes les demandes en attente.
        if ("ADMIN".equals(role)) {

            List<DemandeAnalyse> demandes =
                    demandeAnalyseRepository.findByStatut(
                            StatutDemande.EN_ATTENTE
                    );

            System.out.println("MODE ADMIN");
            System.out.println("NOMBRE DE DEMANDES : " + demandes.size());
            System.out.println("==============================================");

            return demandes;
        }

        // INFIRMIER : uniquement les demandes des médecins
        // appartenant à son cabinet médical.
        if ("INFIRMIER".equals(role)) {

            String cabinetId =
                    accesCabinetService.obtenirCabinetIdInfirmier(session);

            System.out.println("CABINET CONNECTE : " + cabinetId);

            if (cabinetId == null || cabinetId.isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Aucun cabinet médical n'est associé à votre compte."
                );
            }

            List<DemandeAnalyse> demandes =
                    demandeAnalyseRepository
                            .findByMedecin_CabinetMedical_IdAndStatut(
                                    cabinetId.trim(),
                                    StatutDemande.EN_ATTENTE
                            );

            System.out.println("NOMBRE DE DEMANDES TROUVEES : "
                    + demandes.size());

            for (DemandeAnalyse d : demandes) {
                System.out.println(
                        "DEMANDE : " + d.getId()
                                + " | REFERENCE : " + d.getReference()
                                + " | MEDECIN : "
                                + (d.getMedecin() != null
                                ? d.getMedecin().getId()
                                : "NULL")
                );
            }

            System.out.println("==============================================");

            return demandes;
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Vous n'êtes pas autorisé à consulter les demandes disponibles pour la création d'échantillons."
        );
    }

    // =====================================================
    // CHARGER UN ECHANTILLON AVEC VERIFICATION DES DROITS
    // =====================================================

    private Echantillon chargerEchantillonAccessible(
            String id,
            HttpSession session
    ) {

        Echantillon echantillon = echantillonRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Échantillon introuvable : " + id
                ));

        accesCabinetService.verifierAccesDemande(
                echantillon.getDemande(),
                session
        );

        return echantillon;
    }

    // =====================================================
    // CONSULTER TOUS LES ECHANTILLONS
    // =====================================================

    @Transactional(readOnly = true)
    public List<Echantillon> getTousLesEchantillons(
            HttpSession session
    ) {

        String cabinetId =
                accesCabinetService.obtenirCabinetIdInfirmier(session);

        List<Echantillon> echantillons =
                echantillonRepository.findAll();

        if (cabinetId == null) {
            return echantillons;
        }

        return echantillons.stream()
                .filter(e ->
                        e.getDemande() != null
                                && e.getDemande().getMedecin() != null
                                && e.getDemande().getMedecin()
                                .getCabinetMedical() != null
                                && cabinetId.equals(
                                e.getDemande().getMedecin()
                                        .getCabinetMedical().getId()
                        )
                )
                .toList();
    }

    // =====================================================
    // CONSULTER UN ECHANTILLON PAR ID
    // =====================================================

    @Transactional(readOnly = true)
    public Echantillon getEchantillonParId(
            String id,
            HttpSession session
    ) {
        return chargerEchantillonAccessible(id, session);
    }

    // =====================================================
    // RECHERCHER PAR CODE QR
    // =====================================================

    @Transactional(readOnly = true)
    public Echantillon getEchantillonParCodeBarreQR(
            String codeBarreQR,
            HttpSession session
    ) {

        Echantillon echantillon =
                echantillonRepository.findByCodeBarreQR(codeBarreQR)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Aucun échantillon trouvé pour ce code."
                        ));

        accesCabinetService.verifierAccesDemande(
                echantillon.getDemande(),
                session
        );

        return echantillon;
    }

    // =====================================================
    // ECHANTILLONS D'UNE DEMANDE
    // =====================================================

    @Transactional(readOnly = true)
    public List<Echantillon> getEchantillonsParDemande(
            String demandeId,
            HttpSession session
    ) {

        DemandeAnalyse demande =
                demandeAnalyseRepository.findById(demandeId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Demande d'analyse introuvable : " + demandeId
                        ));

        accesCabinetService.verifierAccesDemande(
                demande,
                session
        );

        return echantillonRepository.findByDemandeId(demandeId);
    }

    // =====================================================
    // ECHANTILLONS PAR STATUT
    // =====================================================

    @Transactional(readOnly = true)
    public List<Echantillon> getEchantillonsParStatut(
            StatutEchantillon statut,
            HttpSession session
    ) {

        String cabinetId =
                accesCabinetService.obtenirCabinetIdInfirmier(session);

        List<Echantillon> echantillons =
                echantillonRepository.findByStatut(statut);

        if (cabinetId == null) {
            return echantillons;
        }

        return echantillons.stream()
                .filter(e ->
                        e.getDemande() != null
                                && e.getDemande().getMedecin() != null
                                && e.getDemande().getMedecin()
                                .getCabinetMedical() != null
                                && cabinetId.equals(
                                e.getDemande().getMedecin()
                                        .getCabinetMedical().getId()
                        )
                )
                .toList();
    }

    // =====================================================
    // CREER UN ECHANTILLON
    // =====================================================

    public Echantillon creerEchantillon(
            Echantillon echantillon,
            HttpSession session
    ) {

        if (echantillon == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Les informations de l'échantillon sont obligatoires."
            );
        }

        if (echantillon.getDemande() == null
                || echantillon.getDemande().getId() == null
                || echantillon.getDemande().getId().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Une demande d'analyse doit être associée à l'échantillon."
            );
        }

        String demandeId = echantillon.getDemande().getId();

        DemandeAnalyse demande =
                demandeAnalyseRepository.findById(demandeId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Demande d'analyse introuvable : " + demandeId
                        ));

        // Vérifier les droits d'accès au cabinet médical.
        accesCabinetService.verifierAccesDemande(
                demande,
                session
        );

        // Seules les demandes EN_ATTENTE peuvent recevoir
        // un nouvel échantillon.
        if (demande.getStatut() != StatutDemande.EN_ATTENTE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Seules les demandes en attente peuvent recevoir un nouvel échantillon."
            );
        }

        // Générer automatiquement l'identifiant de l'échantillon.
        if (echantillon.getId() == null
                || echantillon.getId().isBlank()) {

            echantillon.setId(UUID.randomUUID().toString());

        } else if (echantillonRepository.existsById(
                echantillon.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cet identifiant d'échantillon existe déjà."
            );
        }

        // Générer automatiquement un code QR unique.
        if (echantillon.getCodeBarreQR() == null
                || echantillon.getCodeBarreQR().isBlank()) {

            String code;

            do {
                code = "ECH-" + UUID.randomUUID()
                        .toString()
                        .substring(0, 12)
                        .toUpperCase();

            } while (
                    echantillonRepository.existsByCodeBarreQR(code)
            );

            echantillon.setCodeBarreQR(code);

        } else if (echantillonRepository.existsByCodeBarreQR(
                echantillon.getCodeBarreQR())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Ce code QR / code-barres existe déjà."
            );
        }

        // Associer la demande réellement chargée depuis la base.
        echantillon.setDemande(demande);

        // Réinitialiser les associations de livraison.
        echantillon.setMissionLivraison(null);
        echantillon.setAgentLivraison(null);
        echantillon.setInfirmier(null);

        // Statut initial de l'échantillon.
        echantillon.setStatut(
                StatutEchantillon.EN_ATTENTE_PRELEVEMENT
        );

        // Les dates seront renseignées lors des étapes suivantes.
        echantillon.setDatePrelevement(null);
        echantillon.setDatePriseEnCharge(null);
        echantillon.setDateLivraison(null);

        // Enregistrer l'échantillon.
        Echantillon nouvelEchantillon =
                echantillonRepository.save(echantillon);

        // MODIFICATION :
        // Dès que l'échantillon est créé, la demande passe
        // automatiquement au statut ECHANTILLON_COLLECTE.
        demande.setStatut(StatutDemande.ECHANTILLON_COLLECTE);

        // Enregistrer le nouveau statut de la demande.
        demandeAnalyseRepository.save(demande);

        return nouvelEchantillon;
    }

    // =====================================================
    // MODIFIER UN ECHANTILLON
    // =====================================================

    public Echantillon modifierEchantillon(
            String id,
            Echantillon donnees,
            HttpSession session
    ) {

        Echantillon existant =
                chargerEchantillonAccessible(id, session);

        if (donnees == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Les données de modification sont obligatoires."
            );
        }

        if (donnees.getCodeBarreQR() != null
                && !donnees.getCodeBarreQR().isBlank()
                && !donnees.getCodeBarreQR()
                .equals(existant.getCodeBarreQR())) {

            if (echantillonRepository.existsByCodeBarreQR(
                    donnees.getCodeBarreQR())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Ce code QR / code-barres est déjà utilisé."
                );
            }

            existant.setCodeBarreQR(donnees.getCodeBarreQR());
        }

        if (donnees.getDemande() != null
                && donnees.getDemande().getId() != null
                && !donnees.getDemande().getId().isBlank()) {

            String demandeId = donnees.getDemande().getId();

            DemandeAnalyse nouvelleDemande =
                    demandeAnalyseRepository.findById(demandeId)
                            .orElseThrow(() -> new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Demande d'analyse introuvable : " + demandeId
                            ));

            accesCabinetService.verifierAccesDemande(
                    nouvelleDemande,
                    session
            );

            existant.setDemande(nouvelleDemande);
        }

        return echantillonRepository.save(existant);
    }

    // =====================================================
    // CHANGER LE STATUT
    // =====================================================

    public Echantillon changerStatut(
            String id,
            StatutEchantillon nouveauStatut,
            HttpSession session
    ) {

        Echantillon echantillon =
                chargerEchantillonAccessible(id, session);

        if (nouveauStatut == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le nouveau statut est obligatoire."
            );
        }

        StatutEchantillon actuel = echantillon.getStatut();

        if (actuel == nouveauStatut) {
            return echantillon;
        }

        boolean transitionAutorisee = switch (actuel) {

            case EN_ATTENTE_PRELEVEMENT ->
                    nouveauStatut == StatutEchantillon.PRELEVE;

            case PRELEVE ->
                    nouveauStatut == StatutEchantillon.EN_TRANSIT;

            case EN_TRANSIT ->
                    nouveauStatut == StatutEchantillon.RECU_LABO;

            case RECU_LABO ->
                    nouveauStatut == StatutEchantillon.CONFORME
                            || nouveauStatut == StatutEchantillon.NON_CONFORME;

            case CONFORME, NON_CONFORME -> false;
        };

        if (!transitionAutorisee) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Transition de statut interdite : "
                            + actuel + " -> " + nouveauStatut
            );
        }

        LocalDateTime maintenant = LocalDateTime.now();

        switch (nouveauStatut) {

            case PRELEVE ->
                    echantillon.setDatePrelevement(maintenant);

            case EN_TRANSIT ->
                    echantillon.setDatePriseEnCharge(maintenant);

            case RECU_LABO ->
                    echantillon.setDateLivraison(maintenant);

            default -> {
            }
        }

        echantillon.setStatut(nouveauStatut);

        return echantillonRepository.save(echantillon);
    }

    // =====================================================
    // VALIDER LA CONFORMITE
    // =====================================================

    public Echantillon validerConformite(
            String id,
            HttpSession session
    ) {

        Echantillon echantillon =
                chargerEchantillonAccessible(id, session);

        if (echantillon.getStatut()
                != StatutEchantillon.RECU_LABO) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Seul un échantillon reçu au laboratoire peut être déclaré conforme."
            );
        }

        echantillon.setStatut(StatutEchantillon.CONFORME);

        return echantillonRepository.save(echantillon);
    }

    // =====================================================
    // DECLARER NON CONFORME
    // =====================================================

    public Echantillon declarerNonConforme(
            String id,
            HttpSession session
    ) {

        Echantillon echantillon =
                chargerEchantillonAccessible(id, session);

        if (echantillon.getStatut()
                != StatutEchantillon.RECU_LABO) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Seul un échantillon reçu au laboratoire peut être déclaré non conforme."
            );
        }

        echantillon.setStatut(StatutEchantillon.NON_CONFORME);

        return echantillonRepository.save(echantillon);
    }

    // =====================================================
    // LIVRER UN ECHANTILLON
    // =====================================================

    public Echantillon livrerEchantillon(
            String id,
            HttpSession session
    ) {

        Echantillon echantillon =
                chargerEchantillonAccessible(id, session);

        if (echantillon.getStatut()
                != StatutEchantillon.EN_TRANSIT) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "L'échantillon doit être en transit avant sa livraison au laboratoire."
            );
        }

        echantillon.setDateLivraison(LocalDateTime.now());
        echantillon.setStatut(StatutEchantillon.RECU_LABO);

        return echantillonRepository.save(echantillon);
    }

    // =====================================================
    // SUPPRIMER UN ECHANTILLON
    // =====================================================

    public void supprimerEchantillon(
            String id,
            HttpSession session
    ) {

        Echantillon echantillon =
                chargerEchantillonAccessible(id, session);

        if (echantillon.getStatut()
                != StatutEchantillon.EN_ATTENTE_PRELEVEMENT) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Seul un échantillon en attente de prélèvement peut être supprimé."
            );
        }

        if (echantillon.getMissionLivraison() != null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Un échantillon associé à une mission ne peut pas être supprimé."
            );
        }

        echantillonRepository.delete(echantillon);
    }
}
