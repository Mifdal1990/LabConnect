package com.labconnect.labconnect.repository;

import com.labconnect.labconnect.entity.TypeTest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TypeTestRepository extends JpaRepository<TypeTest, String> {

    Optional<TypeTest> findByCode(String code);

    boolean existsByCode(String code);
}