
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "resultats_analyse")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class ResultatAnalyse {

    @Id
    @Column(nullable = false, unique = true)
    private String id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "demande_id", nullable = false)
    @JsonIgnoreProperties({
            "echantillons", "resultats",
            "hibernateLazyInitializer", "handler"
    })
    private DemandeAnalyse demande;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "type_test_id", nullable = true)
    @JsonIgnoreProperties({
            "demandes", "hibernateLazyInitializer", "handler"
    })
    private TypeTest typeTest;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "rapport_id")
    @JsonIgnoreProperties({
            "resultats", "hibernateLazyInitializer", "handler"
    })
    private RapportAnalyse rapport;

    /*
     * Un résultat documentaire représente un PDF associé à une demande.
     * Il ne correspond pas à une valeur médicale ni à un type de test.
     * Les résultats d'analyse classiques continuent d'utiliser typeTest.
     */
    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "document_resultat_id", unique = true)
    @JsonIgnoreProperties({
            "demande",
            "nomFichierStockage",
            "cheminFichier",
            "importePar",
            "hibernateLazyInitializer",
            "handler"
    })
    private DocumentResultat document;

    @Column(name = "date_resultat")
    private LocalDateTime dateResultat;

    @Column(name = "valeur")
    private String valeur;

    @Column(name = "unite")
    private String unite;

    @Column(name = "valeur_reference_min")
    private Double valeurReferenceMin;

    @Column(name = "valeur_reference_max")
    private Double valeurReferenceMax;

    @Column(name = "interpretation", columnDefinition = "TEXT")
    private String interpretation;

    @Column(name = "commentaire", columnDefinition = "TEXT")
    private String commentaire;

    @Column(name = "anormal")
    private Boolean anormal = Boolean.FALSE;

    public ResultatAnalyse() {
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public DemandeAnalyse getDemande() {
        return demande;
    }

    public void setDemande(DemandeAnalyse demande) {
        this.demande = demande;
    }

    public TypeTest getTypeTest() {
        return typeTest;
    }

    public void setTypeTest(TypeTest typeTest) {
        this.typeTest = typeTest;
    }

    public RapportAnalyse getRapport() {
        return rapport;
    }

    public void setRapport(RapportAnalyse rapport) {
        this.rapport = rapport;
    }

    public DocumentResultat getDocument() {
        return document;
    }

    public void setDocument(DocumentResultat document) {
        this.document = document;
    }

    public LocalDateTime getDateResultat() {
        return dateResultat;
    }

    public void setDateResultat(LocalDateTime dateResultat) {
        this.dateResultat = dateResultat;
    }

    public String getValeur() {
        return valeur;
    }

    public void setValeur(String valeur) {
        this.valeur = valeur;
    }

    public String getUnite() {
        return unite;
    }

    public void setUnite(String unite) {
        this.unite = unite;
    }

    public Double getValeurReferenceMin() {
        return valeurReferenceMin;
    }

    public void setValeurReferenceMin(Double valeurReferenceMin) {
        this.valeurReferenceMin = valeurReferenceMin;
    }

    public Double getValeurReferenceMax() {
        return valeurReferenceMax;
    }

    public void setValeurReferenceMax(Double valeurReferenceMax) {
        this.valeurReferenceMax = valeurReferenceMax;
    }

    public String getInterpretation() {
        return interpretation;
    }

    public void setInterpretation(String interpretation) {
        this.interpretation = interpretation;
    }

    public String getCommentaire() {
        return commentaire;
    }

    public void setCommentaire(String commentaire) {
        this.commentaire = commentaire;
    }

    public Boolean getAnormal() {
        return anormal;
    }

    public void setAnormal(Boolean anormal) {
        this.anormal = anormal;
    }
}
