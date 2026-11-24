
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "documents_resultats")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class DocumentResultat {

    @Id
    @Column(length = 50)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "demande_id", nullable = false)
    @JsonIgnoreProperties({
            "tests",
            "echantillons",
            "notifications",
            "rapportAnalyse",
            "hibernateLazyInitializer",
            "handler"
    })
    private DemandeAnalyse demande;

    @Column(name = "nom_fichier_original", nullable = false, length = 255)
    private String nomFichierOriginal;

    @Column(name = "nom_fichier_stockage", nullable = false, length = 255)
    private String nomFichierStockage;

    @Column(name = "chemin_fichier", nullable = false, length = 1000)
    private String cheminFichier;

    @Column(name = "type_mime", nullable = false, length = 100)
    private String typeMime = "application/pdf";

    @Column(name = "taille_fichier", nullable = false)
    private long tailleFichier;

    @Column(name = "date_importation", nullable = false)
    private LocalDateTime dateImportation;

    @Column(name = "importe_par", length = 50)
    private String importePar;

    public DocumentResultat() {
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

    public String getNomFichierOriginal() {
        return nomFichierOriginal;
    }

    public void setNomFichierOriginal(String nomFichierOriginal) {
        this.nomFichierOriginal = nomFichierOriginal;
    }

    public String getNomFichierStockage() {
        return nomFichierStockage;
    }

    public void setNomFichierStockage(String nomFichierStockage) {
        this.nomFichierStockage = nomFichierStockage;
    }

    public String getCheminFichier() {
        return cheminFichier;
    }

    public void setCheminFichier(String cheminFichier) {
        this.cheminFichier = cheminFichier;
    }

    public String getTypeMime() {
        return typeMime;
    }

    public void setTypeMime(String typeMime) {
        this.typeMime = typeMime;
    }

    public long getTailleFichier() {
        return tailleFichier;
    }

    public void setTailleFichier(long tailleFichier) {
        this.tailleFichier = tailleFichier;
    }

    public LocalDateTime getDateImportation() {
        return dateImportation;
    }

    public void setDateImportation(LocalDateTime dateImportation) {
        this.dateImportation = dateImportation;
    }

    public String getImportePar() {
        return importePar;
    }

    public void setImportePar(String importePar) {
        this.importePar = importePar;
    }
}
