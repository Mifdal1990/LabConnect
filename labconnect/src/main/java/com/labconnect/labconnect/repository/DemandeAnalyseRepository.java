
package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.DemandeAnalyse;
import com.labconnect.labconnect.entity.StatutDemande;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DemandeAnalyseRepository
        extends JpaRepository<DemandeAnalyse, String> {

    boolean existsByReference(String reference);

    Optional<DemandeAnalyse> findByReference(String reference);

    @Query("""
        SELECT DISTINCT d
        FROM DemandeAnalyse d
        INNER JOIN d.medecin m
        INNER JOIN m.cabinetMedical c
        LEFT JOIN FETCH d.patient
        WHERE c.id = :cabinetId
          AND d.statut = :statut
        ORDER BY d.dateCreation DESC
        """)
    List<DemandeAnalyse> findByMedecin_CabinetMedical_IdAndStatut(
            @Param("cabinetId") String cabinetId,
            @Param("statut") StatutDemande statut
    );

    @Query("""
        SELECT d
        FROM DemandeAnalyse d
        LEFT JOIN FETCH d.patient
        WHERE d.statut = :statut
        ORDER BY d.dateCreation DESC
        """)
    List<DemandeAnalyse> findByStatut(
            @Param("statut") StatutDemande statut
    );

    List<DemandeAnalyse> findByLaboratoire_IdOrderByDateCreationDesc(
            String laboratoireId
    );

    List<DemandeAnalyse>
    findByLaboratoire_IdAndStatutOrderByDateCreationDesc(
            String laboratoireId,
            StatutDemande statut
    );

    List<DemandeAnalyse> findByLaboratoireIsNull();

    // =========================================================
    // DEMANDES DES LABORATOIRES AFFECTÉS AU PERSONNEL
    // RÉCUPÉRATION DIRECTE DEPUIS LA TABLE D'ASSOCIATION
    // =========================================================

    @Query(value = """
        SELECT DISTINCT da.*
        FROM demandes_analyse da
        INNER JOIN personnel_laboratoire_laboratoires pl
            ON pl.laboratoire_id = da.laboratoire_id
        WHERE pl.personnel_id = :personnelId
        ORDER BY da.date_creation DESC
        """, nativeQuery = true)
    List<DemandeAnalyse> findDemandesByPersonnelLaboratoireId(
            @Param("personnelId") String personnelId
    );
}
