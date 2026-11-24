
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "types_tests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TypeTest {

    @Id
    @Column(length = 50)
    private String id;

    @Column(nullable = false, unique = true)
    private String code;

    @Column(nullable = false)
    private String intitule;

    private String description;

    private Integer delaiExecutionHeures;

    @Column(length = 2000)
    private String instructionsPrelevement;

    // =====================================================
    // RELATION AVEC LES DEMANDES D'ANALYSE
    // =====================================================

    @JsonIgnore
    @ManyToMany(mappedBy = "tests")
    private List<DemandeAnalyse> demandes = new ArrayList<>();

    // =====================================================
    // RELATION AVEC LES LABORATOIRES
    // =====================================================

    @JsonIgnore
    @ManyToMany(mappedBy = "typesTests", fetch = FetchType.LAZY)
    private Set<Laboratoire> laboratoires = new LinkedHashSet<>();
}
