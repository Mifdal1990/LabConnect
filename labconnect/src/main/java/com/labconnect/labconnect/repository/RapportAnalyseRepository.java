
package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.RapportAnalyse;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;
import java.util.Optional;

public interface RapportAnalyseRepository
        extends JpaRepository<RapportAnalyse, String> {

    Optional<RapportAnalyse> findByDemandeId(String demandeId);

    boolean existsByDemandeId(String demandeId);

    @Override
    @EntityGraph(attributePaths = {"demande"})
    List<RapportAnalyse> findAll();

    @EntityGraph(attributePaths = {"demande"})
    Optional<RapportAnalyse> findWithDemandeById(String id);
}
