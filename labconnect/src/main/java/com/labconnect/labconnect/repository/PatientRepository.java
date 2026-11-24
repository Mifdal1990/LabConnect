package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, String> {

    @Query("""
        SELECT DISTINCT p
        FROM Patient p
        LEFT JOIN p.cabinetsMedicaux cm
        WHERE cm.id = :cabinetId OR p.cabinetMedical.id = :cabinetId
    """)
    List<Patient> findByCabinetId(@Param("cabinetId") String cabinetId);

    Optional<Patient> findByCinIgnoreCase(String cin);
}