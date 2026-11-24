
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import {
  CabinetMedical,
  CabinetMedicalForm,
  CabinetMedicalDetails,
  PersonnelDetail,
  CabinetMedicalService
} from '../services/cabinet-medical.service';

@Component({
  selector: 'app-cabinets-medicaux',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cabinets-medicaux.component.html',
  styleUrls: ['./cabinets-medicaux.component.css']
})
export class CabinetsMedicauxComponent implements OnInit {

  cabinets: CabinetMedical[] = [];
  cabinetsFiltres: CabinetMedical[] = [];
  cabinet: CabinetMedical = this.nouveauCabinet();

  detailsVisible = false;
  cabinetDetails: CabinetMedicalDetails | null = null;
  medecinsDetails: PersonnelDetail[] = [];
  infirmiersDetails: PersonnelDetail[] = [];

  recherche = '';
  formulaireVisible = false;
  modeEdition = false;
  enregistrement = false;
  chargement = false;
  chargementDetails = false;

  erreur = '';
  succes = '';

  constructor(
    private cabinetService: CabinetMedicalService
  ) {}

  ngOnInit(): void {
    this.chargerCabinets();
  }

  private nouveauCabinet(): CabinetMedical {
    return {
      id: '',
      nom: '',
      adresse: '',
      ville: '',
      telephone: '',
      localisation: '',
      latitude: null,
      longitude: null
    };
  }

  // =====================================================
  // CHARGEMENT DES CABINETS
  // =====================================================

  chargerCabinets(): void {
    this.chargement = true;
    this.erreur = '';

    this.cabinetService.obtenirTous().subscribe({
      next: donnees => {
        this.cabinets = donnees ?? [];
        this.filtrerCabinets();
        this.chargement = false;
      },
      error: (err: HttpErrorResponse) => {
        this.chargement = false;
        this.erreur = this.extraireErreur(
          err,
          'Impossible de charger les cabinets médicaux.'
        );
      }
    });
  }

  // =====================================================
  // RECHERCHE
  // =====================================================

  filtrerCabinets(): void {
    const terme = this.recherche.trim().toLowerCase();

    this.cabinetsFiltres = this.cabinets.filter(c =>
      (c.id ?? '').toLowerCase().includes(terme) ||
      (c.nom ?? '').toLowerCase().includes(terme) ||
      (c.adresse ?? '').toLowerCase().includes(terme) ||
      (c.ville ?? '').toLowerCase().includes(terme) ||
      (c.telephone ?? '').toLowerCase().includes(terme) ||
      (c.localisation ?? '').toLowerCase().includes(terme) ||
      String(c.latitude ?? '').includes(terme) ||
      String(c.longitude ?? '').includes(terme)
    );
  }

  annulerRecherche(): void {
    this.recherche = '';
    this.filtrerCabinets();
  }

  // =====================================================
  // DETAILS
  // =====================================================

  voirDetails(cabinet: CabinetMedical): void {
    this.erreur = '';
    this.succes = '';
    this.chargementDetails = true;
    this.detailsVisible = true;
    this.cabinetDetails = null;
    this.medecinsDetails = [];
    this.infirmiersDetails = [];

    this.cabinetService.obtenirDetails(cabinet.id).subscribe({
      next: details => {
        this.cabinetDetails = {
          ...details,
          localisation:
            details.localisation ?? cabinet.localisation ?? '',
          latitude:
            details.latitude ?? cabinet.latitude ?? null,
          longitude:
            details.longitude ?? cabinet.longitude ?? null
        };

        this.medecinsDetails = details.medecins ?? [];
        this.infirmiersDetails = details.infirmiers ?? [];
        this.chargementDetails = false;
      },
      error: (err: HttpErrorResponse) => {
        this.chargementDetails = false;
        this.erreur = this.extraireErreur(
          err,
          'Impossible de charger les détails du cabinet.'
        );
      }
    });
  }

  fermerDetails(): void {
    this.detailsVisible = false;
    this.cabinetDetails = null;
    this.medecinsDetails = [];
    this.infirmiersDetails = [];
    this.chargementDetails = false;
  }

  modifierDepuisDetails(): void {
    if (!this.cabinetDetails) {
      return;
    }

    const cabinet = this.cabinets.find(
      c => c.id === this.cabinetDetails?.id
    );

    if (cabinet) {
      this.fermerDetails();
      this.modifierCabinet(cabinet);
    }
  }

  // =====================================================
  // FORMULAIRE
  // =====================================================

  ouvrirFormulaire(): void {
    this.modeEdition = false;
    this.cabinet = this.nouveauCabinet();
    this.erreur = '';
    this.succes = '';
    this.formulaireVisible = true;
  }

  modifierCabinet(cabinet: CabinetMedical): void {
    this.modeEdition = true;

    this.cabinet = {
      id: cabinet.id,
      nom: cabinet.nom ?? '',
      adresse: cabinet.adresse ?? '',
      ville: cabinet.ville ?? '',
      telephone: cabinet.telephone ?? '',
      localisation: cabinet.localisation ?? '',
      latitude: cabinet.latitude ?? null,
      longitude: cabinet.longitude ?? null
    };

    this.erreur = '';
    this.succes = '';
    this.formulaireVisible = true;
  }

  fermerFormulaire(): void {
    if (this.enregistrement) {
      return;
    }

    this.formulaireVisible = false;
    this.erreur = '';
  }

  // =====================================================
  // ENREGISTREMENT
  // =====================================================

  enregistrer(): void {
    this.erreur = '';
    this.succes = '';

    const id = this.cabinet.id?.trim() ?? '';
    const nom = this.cabinet.nom?.trim() ?? '';
    const adresse = this.cabinet.adresse?.trim() ?? '';
    const ville = this.cabinet.ville?.trim() ?? '';
    const telephone = this.cabinet.telephone?.trim() ?? '';
    const localisation = this.cabinet.localisation?.trim() ?? '';

    const latitude = this.cabinet.latitude;
    const longitude = this.cabinet.longitude;

    if (!nom || !adresse || !ville) {
      this.erreur =
        'Veuillez remplir le nom, l’adresse et la ville.';
      return;
    }

    if (
      latitude !== null &&
      latitude !== undefined &&
      (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)
    ) {
      this.erreur = 'La latitude doit être comprise entre -90 et 90.';
      return;
    }

    if (
      longitude !== null &&
      longitude !== undefined &&
      (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)
    ) {
      this.erreur = 'La longitude doit être comprise entre -180 et 180.';
      return;
    }

    const donnees: CabinetMedicalForm = {
      nom,
      adresse,
      ville,
      telephone,
      localisation,
      latitude: latitude ?? null,
      longitude: longitude ?? null
    };

    this.enregistrement = true;
    const estModification = this.modeEdition;

    const requete = estModification
      ? this.cabinetService.modifier(id, donnees)
      : this.cabinetService.creer(donnees);

    requete.subscribe({
      next: cabinetEnregistre => {
        this.enregistrement = false;
        this.formulaireVisible = false;

        this.succes = estModification
          ? `Le cabinet ${cabinetEnregistre.id} a été modifié avec succès.`
          : `Le cabinet ${cabinetEnregistre.id} a été créé avec succès.`;

        this.chargerCabinets();
      },
      error: (err: HttpErrorResponse) => {
        this.enregistrement = false;
        this.erreur = this.extraireErreur(
          err,
          'Une erreur est survenue lors de l’enregistrement du cabinet.'
        );
      }
    });
  }

  // =====================================================
  // SUPPRESSION
  // =====================================================

  supprimerCabinet(cabinet: CabinetMedical): void {
    this.erreur = '';
    this.succes = '';

    const confirmer = window.confirm(
      `Voulez-vous vraiment supprimer le cabinet "${cabinet.nom}" (${cabinet.id}) ?`
    );

    if (!confirmer) {
      return;
    }

    this.cabinetService.supprimer(cabinet.id).subscribe({
      next: () => {
        this.succes =
          `Le cabinet ${cabinet.id} a été supprimé avec succès.`;

        if (this.cabinetDetails?.id === cabinet.id) {
          this.fermerDetails();
        }

        this.chargerCabinets();
      },
      error: (err: HttpErrorResponse) => {
        this.erreur = this.extraireErreur(
          err,
          'Impossible de supprimer ce cabinet.'
        );
      }
    });
  }

  // =====================================================
  // GESTION DES ERREURS
  // =====================================================

  private extraireErreur(
    err: HttpErrorResponse,
    messageDefaut: string
  ): string {

    if (typeof err.error === 'string' && err.error.trim()) {
      return err.error;
    }

    if (err.error && typeof err.error.message === 'string') {
      return err.error.message;
    }

    if (err.status === 0) {
      return 'Impossible de contacter Spring Boot sur le port 8084.';
    }

    if (err.status === 401 || err.status === 403) {
      return 'Accès refusé. Vérifiez votre connexion et vos autorisations.';
    }

    return messageDefaut;
  }
}
