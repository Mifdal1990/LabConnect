
package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.MissionLivraison;
import com.labconnect.labconnect.entity.StatutMissionLivraison;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface MissionLivraisonRepository
        extends JpaRepository<MissionLivraison, String> {

    // Recherche par référence
    boolean existsByReference(String reference);

    Optional<MissionLivraison> findByReference(String reference);

    // Missions d'un agent
    List<MissionLivraison> findByAgentLivraisonId(String agentId);

    // Missions par statut
    List<MissionLivraison> findByStatut(
            StatutMissionLivraison statut
    );

    // Missions contenant au moins un échantillon
    // associé à une demande d'un des laboratoires du personnel
    List<MissionLivraison>
    findDistinctByEchantillons_Demande_Laboratoire_IdIn(
            Collection<String> laboratoireIds
    );

    // Missions par statut et par laboratoire
    List<MissionLivraison>
    findDistinctByStatutAndEchantillons_Demande_Laboratoire_IdIn(
            StatutMissionLivraison statut,
            Collection<String> laboratoireIds
    );

    // Vérifier qu'une mission contient un échantillon
    // associé à l'un des laboratoires du personnel
    boolean existsByIdAndEchantillons_Demande_Laboratoire_IdIn(
            String missionId,
            Collection<String> laboratoireIds
    );
}
