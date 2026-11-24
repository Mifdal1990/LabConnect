package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.Laboratoire;
import com.labconnect.labconnect.entity.TypeTest;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LaboratoireRepository
        extends JpaRepository<Laboratoire, String> {

    List<Laboratoire> findByActifTrue();

    boolean existsByNomIgnoreCase(String nom);

    Optional<Laboratoire> findByNomIgnoreCase(String nom);

    @Query("""
        SELECT DISTINCT t
        FROM Laboratoire l
        JOIN l.typesTests t
        WHERE l.id = :laboratoireId
        ORDER BY t.intitule ASC
    """)
    List<TypeTest> findTypesTestsByLaboratoireId(
            @Param("laboratoireId") String laboratoireId
    );

    @Query("""
        SELECT DISTINCT l
        FROM Laboratoire l
        LEFT JOIN FETCH l.typesTests
        WHERE l.id = :laboratoireId
    """)
    Optional<Laboratoire> findByIdWithTypesTests(
            @Param("laboratoireId") String laboratoireId
    );
}