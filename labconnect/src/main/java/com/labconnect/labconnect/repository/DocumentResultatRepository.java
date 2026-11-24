package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.DocumentResultat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DocumentResultatRepository
        extends JpaRepository<DocumentResultat, String> {

    List<DocumentResultat> findAllByDemande_IdOrderByDateImportationDesc(
            String demandeId
    );

    boolean existsByDemande_Id(String demandeId);
}