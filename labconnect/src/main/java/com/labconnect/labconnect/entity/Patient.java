package com.labconnect.labconnect.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "patients")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Patient {

    @Id
    @Column(length = 50, nullable = false, updatable = false)
    private String id;

    @Column(nullable = false, length = 100)
    private String nom;

    @Column(nullable = false, length = 100)
    private String prenom;

    @Column(length = 30)
    private String cin;

    @Column(name = "date_naissance")
    private LocalDate dateNaissance;

    @Column(length = 20)
    private String genre;

    @Column(name = "num_securite_sociale", length = 100)
    private String numSecuriteSociale;

    @Column(length = 100)
    private String mutuelle;

    @Column(length = 30)
    private String telephone;

    @Column(length = 150)
    private String email;

    @Column(length = 255)
    private String adresse;

    @Column(length = 100)
    private String ville;

    @Column(name = "poids_kg")
    private Double poids;

    @Column(name = "taille_cm")
    private Double taille;

    @Column(name = "groupe_sanguin", length = 10)
    private String groupeSanguin;

    @Column(length = 500)
    private String allergies;

    // Conservé pour compatibilité ascendante (cabinet principal / dernier cabinet)
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "cabinet_medical_id")
    private CabinetMedical cabinetMedical;

    // Relation professionnelle multi-cabinets
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "patient_cabinets",
            joinColumns = @JoinColumn(name = "patient_id"),
            inverseJoinColumns = @JoinColumn(name = "cabinet_medical_id")
    )
    private Set<CabinetMedical> cabinetsMedicaux = new LinkedHashSet<>();
}