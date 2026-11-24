package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "cabinets_medicaux")
public class CabinetMedical {

    @Id
    @Column(name = "id", nullable = false, length = 50)
    private String id;

    @Column(name = "nom", nullable = false)
    private String nom;

    @Column(name = "adresse", nullable = false)
    private String adresse;

    @Column(name = "ville", nullable = false, length = 100)
    private String ville;

    @Column(name = "telephone", length = 30)
    private String telephone;

    @Column(name = "localisation", length = 500)
    private String localisation;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @OneToMany(mappedBy = "cabinetMedical")
    @JsonIgnore
    private List<Medecin> medecins = new ArrayList<>();

    @OneToMany(mappedBy = "cabinetMedical")
    @JsonIgnore
    private List<Infirmier> infirmiers = new ArrayList<>();

    public CabinetMedical() {
    }

    // Constructeur conservé pour ne pas casser les anciens appels.
    public CabinetMedical(
            String id,
            String nom,
            String adresse,
            String ville,
            String telephone) {
        this(id, nom, adresse, ville, telephone, null);
    }

    public CabinetMedical(
            String id,
            String nom,
            String adresse,
            String ville,
            String telephone,
            String localisation) {
        this.id = id;
        this.nom = nom;
        this.adresse = adresse;
        this.ville = ville;
        this.telephone = telephone;
        this.localisation = localisation;
    }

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

    public List<Medecin> getMedecins() {
        return medecins;
    }

    public void setMedecins(List<Medecin> medecins) {
        this.medecins = medecins != null ? medecins : new ArrayList<>();
    }

    public List<Infirmier> getInfirmiers() {
        return infirmiers;
    }

    public void setInfirmiers(List<Infirmier> infirmiers) {
        this.infirmiers = infirmiers != null ? infirmiers : new ArrayList<>();
    }
}