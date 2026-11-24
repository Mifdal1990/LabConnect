
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrimaryKeyJoinColumn;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "infirmiers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@PrimaryKeyJoinColumn(name = "id")
public class Infirmier extends Utilisateur {

    @Column(nullable = false, unique = true, length = 100)
    private String matricule;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cabinet_medical_id")
    @JsonIgnoreProperties({
            "medecins",
            "infirmiers",
            "hibernateLazyInitializer",
            "handler"
    })
    private CabinetMedical cabinetMedical;

    public void marquerEchantillonCollecte(String demandeId) {
        // Logique métier à placer dans InfirmierService
    }

    public void imprimerEtiquette(String echantillonId) {
        // Logique métier à placer dans InfirmierService
    }
}
