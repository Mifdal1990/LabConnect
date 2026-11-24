
package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UtilisateurRepository
        extends JpaRepository<Utilisateur, String> {
}
