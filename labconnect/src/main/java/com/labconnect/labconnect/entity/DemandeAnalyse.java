
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Entity
@Table(name = "demandes_analyse")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class DemandeAnalyse {

    @Id
    @Column(length = 50)
    private String id;

    @Column(nullable = false, unique = true)
    private String reference;

    @Column(nullable = false)
    private LocalDateTime dateCreation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutDemande statut;

    @Column(length = 2000)
    private String remarques;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Patient patient;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "medecin_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Medecin medecin;

    // Laboratoire responsable de la demande.
    // Nullable pour conserver la compatibilité avec les anciennes demandes.
    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "laboratoire_id", nullable = true)
    @JsonIgnoreProperties({
            "typesTests",
            "personnels",
            "hibernateLazyInitializer",
            "handler"
    })
    private Laboratoire laboratoire;

    @ManyToMany
    @JoinTable(
            name = "demande_type_test",
            joinColumns = @JoinColumn(name = "demande_id"),
            inverseJoinColumns = @JoinColumn(name = "type_test_id")
    )
    @JsonIgnoreProperties({"demandes", "hibernateLazyInitializer", "handler"})
    private List<TypeTest> tests = new ArrayList<>();

    @JsonIgnore
    @OneToMany(
            mappedBy = "demande",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    private List<Echantillon> echantillons = new ArrayList<>();

    @JsonIgnore
    @OneToMany(
            mappedBy = "demande",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    private List<Notification> notifications = new ArrayList<>();

    @JsonIgnore
    @OneToOne(
            mappedBy = "demande",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    private RapportAnalyse rapportAnalyse;

    public DemandeAnalyse() {
        // Constructeur nécessaire à Jackson et JPA
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }

    public LocalDateTime getDateCreation() {
        return dateCreation;
    }

    public void setDateCreation(LocalDateTime dateCreation) {
        this.dateCreation = dateCreation;
    }

    public StatutDemande getStatut() {
        return statut;
    }

    public void setStatut(StatutDemande statut) {
        this.statut = statut;
    }

    public String getRemarques() {
        return remarques;
    }

    public void setRemarques(String remarques) {
        this.remarques = remarques;
    }

    public Patient getPatient() {
        return patient;
    }

    public void setPatient(Patient patient) {
        this.patient = patient;
    }

    public Medecin getMedecin() {
        return medecin;
    }

    public void setMedecin(Medecin medecin) {
        this.medecin = medecin;
    }

    public Laboratoire getLaboratoire() {
        return laboratoire;
    }

    public void setLaboratoire(Laboratoire laboratoire) {
        this.laboratoire = laboratoire;
    }

    public List<TypeTest> getTests() {
        return tests;
    }

    public void setTests(List<TypeTest> tests) {
        this.tests = tests != null ? tests : new ArrayList<>();
    }

    public List<Echantillon> getEchantillons() {
        return echantillons;
    }

    public void setEchantillons(List<Echantillon> echantillons) {
        this.echantillons = echantillons != null
                ? echantillons : new ArrayList<>();
    }

    public List<Notification> getNotifications() {
        return notifications;
    }

    public void setNotifications(List<Notification> notifications) {
        this.notifications = notifications != null
                ? notifications : new ArrayList<>();
    }

    public RapportAnalyse getRapportAnalyse() {
        return rapportAnalyse;
    }

    public void setRapportAnalyse(RapportAnalyse rapportAnalyse) {
        this.rapportAnalyse = rapportAnalyse;
    }

    public void ajouterTest(TypeTest test) {
        if (test != null && !tests.contains(test)) {
            tests.add(test);
        }
    }

    public void changerStatut(StatutDemande nouveauStatut) {
        if (nouveauStatut != null) {
            this.statut = nouveauStatut;
        }
    }

    public boolean testTerminee() {
        return statut == StatutDemande.TERMINE;
    }

    @JsonProperty("etatEchantillonnage")
    public String getEtatEchantillonnage() {
        if (echantillons == null || echantillons.isEmpty()) {
            return "SANS_ECHANTILLON";
        }

        return echantillons.stream()
                .map(Echantillon::getStatut)
                .filter(s -> s != null)
                .map(Enum::name)
                .distinct()
                .collect(Collectors.joining(","));
    }

    @JsonProperty("nombreEchantillons")
    public int getNombreEchantillons() {
        return echantillons == null ? 0 : echantillons.size();
    }
}
