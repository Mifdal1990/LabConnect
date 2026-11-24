
package com.labconnect.labconnect.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "medecins")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Medecin extends Utilisateur {

    @Column(name = "numero_licence", length = 100)
    private String numeroLicence;

    @Column(length = 150)
    private String specialite;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cabinet_medical_id")
    @JsonIgnoreProperties({
            "medecins",
            "infirmiers",
            "hibernateLazyInitializer",
            "handler"
    })
    private CabinetMedical cabinetMedical;
}
