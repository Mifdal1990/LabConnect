package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.CabinetMedical;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface CabinetMedicalRepository
        extends JpaRepository<CabinetMedical, String> {

    @Query(
            value = "SELECT nextval('cabinet_medical_seq')",
            nativeQuery = true
    )
    Long obtenirProchainNumero();
}