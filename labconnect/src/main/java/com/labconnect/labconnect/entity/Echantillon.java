
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "echantillons")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Echantillon {

    @Id
    @Column(length = 50)
    private String id;

    /**
     * Code QR / code-barres unique de l'échantillon.
     */
    @Column(
            name = "code_barre_qr",
            nullable = false,
            unique = true
    )
    private String codeBarreQR;

    /**
     * Date et heure du prélèvement.
     */
    private LocalDateTime datePrelevement;

    /**
     * Date et heure de prise en charge.
     */
    private LocalDateTime datePriseEnCharge;

    /**
     * Date et heure de livraison.
     */
    private LocalDateTime dateLivraison;

    /**
     * État actuel de l'échantillon.
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private StatutEchantillon statut;

    /**
     * Demande d'analyse associée.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "demande_id", nullable = false)
    private DemandeAnalyse demande;

    /**
     * Infirmier ayant effectué le prélèvement.
     */
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "infirmier_id")
    private Infirmier infirmier;

    /**
     * Agent de livraison.
     */
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agent_livraison_id")
    private AgentLivraison agentLivraison;

    /**
     * Mission de livraison associée.
     * La relation complète n'est jamais exposée en JSON.
     */
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mission_livraison_id")
    private MissionLivraison missionLivraison;

    /**
     * Expose uniquement l'identifiant de la mission.
     * Angular reçoit missionLivraisonId.
     */
    @JsonProperty("missionLivraisonId")
    public String getMissionLivraisonId() {
        if (missionLivraison == null) {
            return null;
        }

        return missionLivraison.getId();
    }

    /**
     * Retourne le code QR.
     */
    public String genererCodeQR() {
        return codeBarreQR;
    }

    /**
     * Vérifie si l'échantillon est conforme.
     */
    public boolean validerConformite() {
        return statut == StatutEchantillon.CONFORME;
    }
}
