
package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.ResultatAnalyse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ResultatAnalyseRepository
        extends JpaRepository<ResultatAnalyse, String> {

    List<ResultatAnalyse> findByDemandeId(String demandeId);

    List<ResultatAnalyse> findByTypeTestId(String typeTestId);

    List<ResultatAnalyse> findByRapportId(String rapportId);

    java.util.Optional<ResultatAnalyse> findByDocumentId(String documentId);

    long countByDemandeId(String demandeId);

    long countByRapportId(String rapportId);

    /*
     * Retourne uniquement les résultats des demandes
     * appartenant aux laboratoires affectés au personnel connecté.
     */
    @Query(value = """
            SELECT DISTINCT ra.*
            FROM resultats_analyse ra
            INNER JOIN demandes_analyse da
                ON da.id = ra.demande_id
            INNER JOIN personnel_laboratoire_laboratoires pll
                ON pll.laboratoire_id = da.laboratoire_id
            WHERE pll.personnel_id = :personnelId
            """, nativeQuery = true)
    List<ResultatAnalyse> findByLaboratoiresDuPersonnel(
            @Param("personnelId") String personnelId
    );

    /*
     * Recherche le numéro le plus élevé parmi les identifiants RES-123.
     */
    @Query(value = """
            SELECT COALESCE(
                MAX(CAST(SUBSTRING(id FROM 5) AS INTEGER)),
                0
            )
            FROM resultats_analyse
            WHERE id ~ '^RES-[0-9]+$'
            """, nativeQuery = true)
    long trouverDernierNumeroResultat();
}
