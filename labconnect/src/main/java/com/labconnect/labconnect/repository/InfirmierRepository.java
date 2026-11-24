
package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.Infirmier;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InfirmierRepository extends JpaRepository<Infirmier, String> {

    boolean existsByCabinetMedical_Id(String id);

    List<Infirmier> findByCabinetMedical_Id(String cabinetId);

    boolean existsByMatricule(String matricule);
}
