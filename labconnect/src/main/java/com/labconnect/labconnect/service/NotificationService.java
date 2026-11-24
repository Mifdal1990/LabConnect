
package com.labconnect.labconnect.service;

import com.labconnect.labconnect.entity.DemandeAnalyse;
import com.labconnect.labconnect.entity.Notification;
import com.labconnect.labconnect.entity.Utilisateur;
import com.labconnect.labconnect.repository.NotificationRepository;
import com.labconnect.labconnect.repository.UtilisateurRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@Transactional
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UtilisateurRepository utilisateurRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            UtilisateurRepository utilisateurRepository) {

        this.notificationRepository = notificationRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    // =========================================================
    // NOTIFIER LE MEDECIN LORSQU'UN RAPPORT EST VALIDE
    // =========================================================

    public Notification notifierRapportValide(DemandeAnalyse demande) {

        if (demande == null || demande.getId() == null
                || demande.getId().isBlank()) {

            throw new IllegalStateException(
                    "Impossible de notifier le médecin : demande absente."
            );
        }

        if (demande.getMedecin() == null
                || demande.getMedecin().getId() == null
                || demande.getMedecin().getId().isBlank()) {

            throw new IllegalStateException(
                    "Impossible de notifier le médecin : médecin absent."
            );
        }

        String medecinId = demande.getMedecin().getId();

        // Vérifier que le médecin existe.
        Utilisateur medecin = utilisateurRepository.findById(medecinId)
                .orElseThrow(() -> new IllegalStateException(
                        "Médecin introuvable : " + medecinId
                ));

        // Vérifier son rôle.
        if (!"MEDECIN".equalsIgnoreCase(medecin.getRole())) {
            throw new IllegalStateException(
                    "Le destinataire sélectionné n'est pas un médecin."
            );
        }

        String titre = "Résultats d'analyse disponibles";

        // Éviter de créer plusieurs notifications pour la même demande.
        Optional<Notification> notificationExistante =
                notificationRepository
                        .findFirstByDemandeIdAndDestinataireIdAndTitre(
                                demande.getId(),
                                medecinId,
                                titre
                        );

        if (notificationExistante.isPresent()) {
            return notificationExistante.get();
        }

        // Créer la notification.
        Notification notification = new Notification();

        notification.setId(UUID.randomUUID().toString());

        notification.setTitre(titre);

        notification.setMessage(
                "Le rapport d'analyse de la demande "
                        + demande.getReference()
                        + " a été validé. "
                        + "Vous pouvez maintenant consulter et imprimer "
                        + "les résultats dans votre espace médecin."
        );

        notification.setDateCreation(LocalDateTime.now());
        notification.setLue(false);
        notification.setDemande(demande);
        notification.setDestinataire(medecin);

        return notificationRepository.save(notification);
    }

    // =========================================================
    // RÉCUPÉRER TOUTES LES NOTIFICATIONS DU MÉDECIN
    // =========================================================

    @Transactional(readOnly = true)
    public List<Notification> getNotificationsDuMedecin(String medecinId) {

        verifierMedecin(medecinId);

        return notificationRepository
                .findByDestinataireIdOrderByDateCreationDesc(medecinId);
    }

    // =========================================================
    // RÉCUPÉRER UNIQUEMENT LES NOTIFICATIONS NON LUES
    // =========================================================

    @Transactional(readOnly = true)
    public List<Notification> getNotificationsNonLues(String medecinId) {

        verifierMedecin(medecinId);

        return notificationRepository
                .findByDestinataireIdAndLueFalseOrderByDateCreationDesc(
                        medecinId
                );
    }

    // =========================================================
    // COMPTER LES NOTIFICATIONS NON LUES
    // =========================================================

    @Transactional(readOnly = true)
    public long compterNotificationsNonLues(String medecinId) {

        verifierMedecin(medecinId);

        return notificationRepository
                .findByDestinataireIdAndLueFalseOrderByDateCreationDesc(
                        medecinId
                )
                .size();
    }

    // =========================================================
    // MARQUER UNE NOTIFICATION COMME LUE
    // =========================================================

    public Notification marquerCommeLue(String notificationId) {

        if (notificationId == null || notificationId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant de la notification est obligatoire."
            );
        }

        Notification notification = notificationRepository
                .findById(notificationId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Notification introuvable : " + notificationId
                ));

        notification.setLue(true);

        return notificationRepository.save(notification);
    }

    // =========================================================
    // MARQUER TOUTES LES NOTIFICATIONS COMME LUES
    // =========================================================

    public void marquerToutesCommeLues(String medecinId) {

        verifierMedecin(medecinId);

        List<Notification> notifications =
                notificationRepository
                        .findByDestinataireIdAndLueFalseOrderByDateCreationDesc(
                                medecinId
                        );

        for (Notification notification : notifications) {
            notification.setLue(true);
        }

        notificationRepository.saveAll(notifications);
    }

    // =========================================================
    // VÉRIFIER QUE L'UTILISATEUR EST UN MÉDECIN
    // =========================================================

    private void verifierMedecin(String medecinId) {

        if (medecinId == null || medecinId.isBlank()) {
            throw new IllegalArgumentException(
                    "L'identifiant du médecin est obligatoire."
            );
        }

        Utilisateur utilisateur = utilisateurRepository
                .findById(medecinId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Utilisateur introuvable : " + medecinId
                ));

        if (!"MEDECIN".equalsIgnoreCase(utilisateur.getRole())) {
            throw new IllegalArgumentException(
                    "Cet utilisateur n'est pas un médecin."
            );
        }
    }
}
