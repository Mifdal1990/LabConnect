
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "rapports_analyse")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RapportAnalyse {

    @Id
    @Column(length = 50)
    private String id;

    /*
     * Un rapport appartient à une seule demande.
     * Une demande possède au maximum un rapport.
     */
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "demande_id",
            nullable = false,
            unique = true
    )
    @JsonIgnoreProperties({
            "hibernateLazyInitializer",
            "handler",
            "rapport",
            "rapportAnalyse",
            "resultats",
            "medecin",
            "patient"
    })
    private DemandeAnalyse demande;

    @Column(nullable = false)
    private LocalDateTime dateCreation;

    @Column(length = 5000)
    private String conclusion;

    @Column(length = 5000)
    private String commentaire;

    @Enumerated(EnumType.STRING)
    @Column(length = 50)
    private StatutRapport statut;

    /*
     * Les résultats sont gérés via les endpoints dédiés.
     * On ne les expose pas dans le JSON du rapport afin
     * d'éviter les boucles et les erreurs de chargement LAZY.
     */
    @JsonIgnore
    @OneToMany(mappedBy = "rapport")
    private List<ResultatAnalyse> resultats = new ArrayList<>();

    /*
     * Ajouter un résultat au rapport.
     */
    public void ajouterResultat(ResultatAnalyse resultat) {
        if (resultat == null) {
            return;
        }

        if (resultats == null) {
            resultats = new ArrayList<>();
        }

        if (!resultats.contains(resultat)) {
            resultats.add(resultat);
        }

        resultat.setRapport(this);
    }

    /*
     * Retirer un résultat du rapport.
     */
    public void retirerResultat(ResultatAnalyse resultat) {
        if (resultat == null) {
            return;
        }

        if (resultats != null) {
            resultats.remove(resultat);
        }

        if (resultat.getRapport() == this) {
            resultat.setRapport(null);
        }
    }

    public boolean estTermine() {
        return statut == StatutRapport.TERMINE;
    }

    public boolean estValide() {
        return statut == StatutRapport.VALIDE;
    }

    public boolean estArchive() {
        return statut == StatutRapport.ARCHIVE;
    }

    public boolean estModifiable() {
        return statut != StatutRapport.VALIDE
                && statut != StatutRapport.ARCHIVE;
    }

    public boolean possedeUneConclusion() {
        return conclusion != null && !conclusion.isBlank();
    }
}
