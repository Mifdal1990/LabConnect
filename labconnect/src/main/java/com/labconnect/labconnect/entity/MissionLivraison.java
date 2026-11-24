
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "missions_livraison",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_mission_reference",
                        columnNames = "reference"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MissionLivraison {

    @Id
    @Column(length = 50)
    private String id;

    @Column(nullable = false, unique = true, length = 100)
    private String reference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "agent_livraison_id", nullable = false)
    private AgentLivraison agentLivraison;

    @Column(name = "id_vehicule", length = 100)
    private String idVehicule;

    @Column(name = "point_depart", length = 300)
    private String pointDepart;

    @Column(length = 300)
    private String destination;

    @Column(name = "date_planifiee", nullable = false)
    private LocalDateTime datePlanifiee;

    @Column(name = "date_debut")
    private LocalDateTime dateDebut;

    @Column(name = "date_fin")
    private LocalDateTime dateFin;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatutMissionLivraison statut;

    @Column(length = 2000)
    private String observations;

    @JsonIgnore
    @OneToMany(mappedBy = "missionLivraison")
    private List<Echantillon> echantillons = new ArrayList<>();
}
