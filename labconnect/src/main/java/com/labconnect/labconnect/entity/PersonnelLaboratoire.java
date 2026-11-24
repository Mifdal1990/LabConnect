
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;
import jakarta.persistence.*;

import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "personnels_laboratoire")
@JsonIgnoreProperties({
        "hibernateLazyInitializer",
        "handler"
})
public class PersonnelLaboratoire extends Utilisateur {

    @Column(name = "matricule_labo", unique = true)
    private String matriculeLabo;

    @Column(name = "specialite_analyse")
    private String specialiteAnalyse;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "personnel_laboratoire_laboratoires",
            joinColumns = @JoinColumn(name = "personnel_id"),
            inverseJoinColumns = @JoinColumn(name = "laboratoire_id"),
            uniqueConstraints = @UniqueConstraint(
                    columnNames = {"personnel_id", "laboratoire_id"}
            )
    )
    @JsonIgnoreProperties({
            "personnels",
            "hibernateLazyInitializer",
            "handler"
    })
    private Set<Laboratoire> laboratoires = new LinkedHashSet<>();

    public PersonnelLaboratoire() {
        super();
    }

    public String getMatriculeLabo() {
        return matriculeLabo;
    }

    public void setMatriculeLabo(String matriculeLabo) {
        this.matriculeLabo = matriculeLabo;
    }

    public String getSpecialiteAnalyse() {
        return specialiteAnalyse;
    }

    public void setSpecialiteAnalyse(String specialiteAnalyse) {
        this.specialiteAnalyse = specialiteAnalyse;
    }

    public Set<Laboratoire> getLaboratoires() {
        if (laboratoires == null) {
            laboratoires = new LinkedHashSet<>();
        }
        return laboratoires;
    }

    @JsonSetter(nulls = Nulls.SKIP)
    public void setLaboratoires(Set<Laboratoire> laboratoires) {
        if (laboratoires != null) {
            this.laboratoires = laboratoires;
        }
    }

    public void ajouterLaboratoire(Laboratoire laboratoire) {
        if (laboratoire != null) {
            getLaboratoires().add(laboratoire);
            laboratoire.ajouterPersonnel(this);
        }
    }

    public void retirerLaboratoire(Laboratoire laboratoire) {
        if (laboratoire != null) {
            getLaboratoires().remove(laboratoire);
            laboratoire.retirerPersonnel(this);
        }
    }

    public void viderLaboratoires() {
        for (Laboratoire laboratoire :
                new LinkedHashSet<>(getLaboratoires())) {
            retirerLaboratoire(laboratoire);
        }
    }
}
