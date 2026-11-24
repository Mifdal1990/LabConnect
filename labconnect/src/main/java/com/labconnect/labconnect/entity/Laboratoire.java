
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonSetter;
import jakarta.persistence.*;

import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "laboratoires")
public class Laboratoire {

    @Id
    @Column(length = 50)
    private String id;

    @Column(nullable = false, length = 150)
    private String nom;

    @Column(length = 255)
    private String adresse;

    @Column(length = 100)
    private String ville;

    @Column(length = 30)
    private String telephone;

    @Column(length = 150)
    private String email;

    @Column(length = 100)
    private String agrement;

    @Column(length = 500)
    private String localisation;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @Column(nullable = false)
    private boolean actif = true;

    @ManyToMany(mappedBy = "laboratoires", fetch = FetchType.LAZY)
    @JsonIgnore
    private Set<PersonnelLaboratoire> personnels = new LinkedHashSet<>();

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "laboratoire_types_tests",
            joinColumns = @JoinColumn(name = "laboratoire_id"),
            inverseJoinColumns = @JoinColumn(name = "type_test_id"),
            uniqueConstraints = @UniqueConstraint(
                    columnNames = {"laboratoire_id", "type_test_id"}
            )
    )
    @JsonIgnore
    private Set<TypeTest> typesTests = new LinkedHashSet<>();

    public Laboratoire() {
    }

    // GETTERS ET SETTERS

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getAdresse() {
        return adresse;
    }

    public void setAdresse(String adresse) {
        this.adresse = adresse;
    }

    public String getVille() {
        return ville;
    }

    public void setVille(String ville) {
        this.ville = ville;
    }

    public String getTelephone() {
        return telephone;
    }

    public void setTelephone(String telephone) {
        this.telephone = telephone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getAgrement() {
        return agrement;
    }

    public void setAgrement(String agrement) {
        this.agrement = agrement;
    }

    public String getLocalisation() {
        return localisation;
    }

    public void setLocalisation(String localisation) {
        this.localisation = localisation;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public boolean isActif() {
        return actif;
    }

    @JsonSetter("actif")
    public void setActif(Boolean actif) {
        this.actif = actif == null || actif;
    }

    public Set<PersonnelLaboratoire> getPersonnels() {
        if (personnels == null) {
            personnels = new LinkedHashSet<>();
        }
        return personnels;
    }

    public void setPersonnels(Set<PersonnelLaboratoire> personnels) {
        this.personnels = personnels != null
                ? personnels
                : new LinkedHashSet<>();
    }

    public Set<TypeTest> getTypesTests() {
        if (typesTests == null) {
            typesTests = new LinkedHashSet<>();
        }
        return typesTests;
    }

    public void setTypesTests(Set<TypeTest> typesTests) {
        this.typesTests = typesTests != null
                ? typesTests
                : new LinkedHashSet<>();
    }

    // GESTION DES PERSONNELS

    public void ajouterPersonnel(PersonnelLaboratoire personnel) {
        if (personnel != null) {
            getPersonnels().add(personnel);
        }
    }

    public void retirerPersonnel(PersonnelLaboratoire personnel) {
        if (personnel != null) {
            getPersonnels().remove(personnel);
        }
    }

    // GESTION DES TYPES D'ANALYSES

    public void ajouterTypeTest(TypeTest typeTest) {
        if (typeTest != null) {
            getTypesTests().add(typeTest);
            typeTest.getLaboratoires().add(this);
        }
    }

    public void retirerTypeTest(TypeTest typeTest) {
        if (typeTest != null) {
            getTypesTests().remove(typeTest);
            typeTest.getLaboratoires().remove(this);
        }
    }
}
