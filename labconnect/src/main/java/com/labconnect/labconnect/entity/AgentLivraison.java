
package com.labconnect.labconnect.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "agents_livraison")
@Getter
@Setter
@NoArgsConstructor
public class AgentLivraison extends Utilisateur {

    @Column(name = "id_vehicule", length = 100)
    private String idVehicule;

    @Column(name = "zone_affectee", length = 255)
    private String zoneAffectee;
}
