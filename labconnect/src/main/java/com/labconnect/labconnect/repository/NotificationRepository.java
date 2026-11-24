package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationRepository
        extends JpaRepository<Notification, String> {

    List<Notification> findByDestinataireIdOrderByDateCreationDesc(
            String destinataireId
    );

    List<Notification> findByDestinataireIdAndLueFalseOrderByDateCreationDesc(
            String destinataireId
    );

    boolean existsByDemandeIdAndDestinataireIdAndTitre(
            String demandeId,
            String destinataireId,
            String titre
    );

    Optional<Notification> findFirstByDemandeIdAndDestinataireIdAndTitre(
            String demandeId,
            String destinataireId,
            String titre
    );
}