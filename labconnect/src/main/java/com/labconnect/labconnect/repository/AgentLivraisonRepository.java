
package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.AgentLivraison;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AgentLivraisonRepository
        extends JpaRepository<AgentLivraison, String> {

    boolean existsByIdVehicule(String idVehicule);

    Optional<AgentLivraison> findByIdVehicule(String idVehicule);
}
