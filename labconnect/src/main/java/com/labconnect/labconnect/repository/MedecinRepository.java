
package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.Medecin;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MedecinRepository
        extends JpaRepository<Medecin, String> {

    boolean existsByCabinetMedical_Id(String id);

    List<Medecin> findByCabinetMedical_Id(String cabinetId);
}
