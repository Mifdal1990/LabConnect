
package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.Echantillon;
import com.labconnect.labconnect.entity.StatutEchantillon;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EchantillonRepository extends JpaRepository<Echantillon, String> {

    // ============================================================
    // RECHERCHE PAR DEMANDE
    // ============================================================

    List<Echantillon> findByDemande_Id(String demandeId);

    default List<Echantillon> findByDemandeId(String demandeId) {
        return findByDemande_Id(demandeId);
    }

    long countByDemande_Id(String demandeId);

    default long countByDemandeId(String demandeId) {
        return countByDemande_Id(demandeId);
    }

    // ============================================================
    // RECHERCHE PAR CODE QR / CODE-BARRES
    // ============================================================

    Optional<Echantillon> findByCodeBarreQR(String codeBarreQR);

    boolean existsByCodeBarreQR(String codeBarreQR);

    // ============================================================
    // RECHERCHE PAR STATUT
    // ============================================================

    List<Echantillon> findByStatut(StatutEchantillon statut);

    List<Echantillon> findByStatutIn(
            List<StatutEchantillon> statuts
    );

    // ============================================================
    // RECHERCHE PAR MISSION DE LIVRAISON
    // ============================================================

    List<Echantillon> findByMissionLivraison_Id(String missionId);

    default List<Echantillon> findByMissionLivraisonId(String missionId) {
        return findByMissionLivraison_Id(missionId);
    }

    boolean existsByIdAndMissionLivraison_Id(
            String id,
            String missionId
    );

    default boolean existsByIdAndMissionLivraisonId(
            String id,
            String missionId
    ) {
        return existsByIdAndMissionLivraison_Id(id, missionId);
    }

    // ============================================================
    // ECHANTILLONS NON AFFECTES A UNE MISSION
    // ============================================================

    List<Echantillon> findByMissionLivraisonIsNullAndStatutIn(
            List<StatutEchantillon> statuts
    );

    // ============================================================
    // ECHANTILLONS D'UNE DEMANDE NON AFFECTES A UNE MISSION
    // ============================================================

    List<Echantillon> findByDemande_IdAndMissionLivraisonIsNullAndStatutIn(
            String demandeId,
            List<StatutEchantillon> statuts
    );
}
