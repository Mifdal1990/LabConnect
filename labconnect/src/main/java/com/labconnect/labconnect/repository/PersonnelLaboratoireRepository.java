
package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.PersonnelLaboratoire;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PersonnelLaboratoireRepository
        extends JpaRepository<PersonnelLaboratoire, String> {

    // Rechercher un personnel par son matricule
    Optional<PersonnelLaboratoire> findByMatriculeLabo(String matriculeLabo);

    // Vérifier l'unicité du matricule
    boolean existsByMatriculeLabo(String matriculeLabo);

    // Récupérer le personnel affecté à un laboratoire
    List<PersonnelLaboratoire> findByLaboratoires_Id(String laboratoireId);

    // Vérifier si un personnel est affecté à un laboratoire
    boolean existsByIdAndLaboratoires_Id(String personnelId, String laboratoireId);

    // Rechercher par spécialité
    List<PersonnelLaboratoire> findBySpecialiteAnalyseContainingIgnoreCase(
            String specialite
    );
}
