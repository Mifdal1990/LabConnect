import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  Medecin,
  MedecinService,
  NouveauMedecin
} from '../medecin.service';

import {
  CabinetMedical,
  CabinetMedicalService
} from '../../services/cabinet-medical.service';

@Component({
  selector: 'app-medecin-liste',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './medecin-liste.component.html',
  styleUrl: './medecin-liste.component.css'
})
export class MedecinListeComponent implements OnInit {

  medecins: Medecin[] = [];
  cabinetsMedicaux: CabinetMedical[] = [];

  recherche = '';

  medecinSelectionne: Medecin | null = null;
  medecinFormulaire: Medecin = this.creerMedecinVide();

  modeFormulaire = false;
  modeModification = false;

  chargement = false;
  chargementCabinets = false;
  enregistrement = false;

  erreur = '';
  message = '';

  constructor(
    private medecinService: MedecinService,
    private cabinetService: CabinetMedicalService
  ) {}

  ngOnInit(): void {
    this.chargerMedecins();
    this.chargerCabinetsMedicaux();
  }

  get medecinsFiltres(): Medecin[] {
    const terme = this.recherche.trim().toLowerCase();
    if (!terme) {
      return this.medecins;
    }

    return this.medecins.filter((m) => {
      const nomComplet = `${m.prenom || ''} ${m.nom || ''}`.toLowerCase();
      const id = (m.id || '').toLowerCase();
      const email = (m.email || '').toLowerCase();
      const tel = (m.telephone || '').toLowerCase();
      const specialite = (m.specialite || '').toLowerCase();
      const licence = (m.numeroLicence || '').toLowerCase();
      const cabinet = (m.cabinetMedical?.nom || '').toLowerCase();

      return (
        nomComplet.includes(terme) ||
        id.includes(terme) ||
        email.includes(terme) ||
        tel.includes(terme) ||
        specialite.includes(terme) ||
        licence.includes(terme) ||
        cabinet.includes(terme)
      );
    });
  }

  get totalMedecins(): number {
    return this.medecins.length;
  }

  get medecinsActifsCount(): number {
    return this.medecins.filter((m) => !!m.actif).length;
  }

  get medecinsInactifsCount(): number {
    return this.medecins.filter((m) => !m.actif).length;
  }

  initiales(medecin: Medecin): string {
    const p = (medecin.prenom || '').trim();
    const n = (medecin.nom || '').trim();
    const init = `${p ? p[0] : ''}${n ? n[0] : ''}`.toUpperCase();
    return init || 'MD';
  }

  chargerMedecins(): void {
    this.chargement = true;
    this.erreur = '';

    this.medecinService.getMedecins().subscribe({
      next: (data) => {
        this.medecins = data;
        this.chargement = false;
      },
      error: (error) => {
        console.error('Erreur chargement médecins :', error);
        this.erreur = 'Impossible de charger les médecins.';
        this.chargement = false;
      }
    });
  }

  chargerCabinetsMedicaux(): void {
    this.chargementCabinets = true;

    this.cabinetService.obtenirTous().subscribe({
      next: (data) => {
        this.cabinetsMedicaux = data;
        this.chargementCabinets = false;
      },
      error: (error) => {
        console.error('Erreur chargement cabinets :', error);
        this.chargementCabinets = false;
        this.erreur = 'Impossible de charger les cabinets médicaux.';
      }
    });
  }

  creerMedecinVide(): Medecin {
    return {
      id: '',
      nom: '',
      prenom: '',
      email: '',
      telephone: '',
      motDePasseHash: '',
      actif: true,
      role: 'MEDECIN',
      numeroLicence: '',
      specialite: '',
      cabinetMedical: null
    };
  }

  comparerCabinets(
    a: CabinetMedical | null,
    b: CabinetMedical | null
  ): boolean {
    return a?.id === b?.id;
  }

  nouveauMedecin(): void {
    this.medecinFormulaire = this.creerMedecinVide();
    this.modeFormulaire = true;
    this.modeModification = false;
    this.message = '';
    this.erreur = '';
  }

  modifierMedecin(medecin: Medecin): void {
    this.medecinFormulaire = {
      ...medecin,
      cabinetMedical: medecin.cabinetMedical
        ? { ...medecin.cabinetMedical }
        : null
    };

    this.modeFormulaire = true;
    this.modeModification = true;
    this.message = '';
    this.erreur = '';
  }

  annuler(): void {
    this.modeFormulaire = false;
    this.modeModification = false;
    this.enregistrement = false;
    this.medecinFormulaire = this.creerMedecinVide();
    this.erreur = '';
  }

  private extraireMessageErreurMedecin(error: any, email?: string): string {
    const brut = [
      error?.error?.message,
      error?.error?.detail,
      error?.error?.error,
      typeof error?.error === 'string' ? error.error : '',
      error?.message
    ]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .join(' ');

    const texteLower = brut.toLowerCase();
    const emailPropre = (email || '').trim();

    const estDoublonEmail =
      error?.status === 409 ||
      texteLower.includes('(email)=') ||
      texteLower.includes('clé dupliquée') ||
      texteLower.includes('duplicate key') ||
      texteLower.includes('unique constraint') ||
      texteLower.includes('uk6ldvumu3hqvnmmxy1b6lsxwqy') ||
      (texteLower.includes('email') &&
        (texteLower.includes('existe') || texteLower.includes('duplicate')));

    if (estDoublonEmail) {
      return emailPropre
        ? `L'adresse e-mail « ${emailPropre} » est déjà utilisée par un autre compte.`
        : 'Cette adresse e-mail est déjà utilisée par un autre compte.';
    }

    if (error?.status === 0) {
      return 'Impossible de contacter le serveur. Vérifiez que le service est démarré.';
    }

    if (
      error?.error?.message &&
      !error.error.message.includes('could not execute statement')
    ) {
      return error.error.message;
    }

    return 'Erreur lors de l’enregistrement du médecin. Veuillez vérifier les informations saisies.';
  }

  enregistrerMedecin(): void {
    this.erreur = '';
    this.message = '';

    if (this.enregistrement) {
      return;
    }

    const medecin = this.medecinFormulaire;

    if (!medecin.nom.trim()) {
      this.erreur = 'Le nom est obligatoire.';
      return;
    }

    if (!medecin.prenom.trim()) {
      this.erreur = 'Le prénom est obligatoire.';
      return;
    }

    if (!medecin.numeroLicence.trim()) {
      this.erreur = 'Le numéro de licence est obligatoire.';
      return;
    }

    if (!medecin.specialite.trim()) {
      this.erreur = 'La spécialité est obligatoire.';
      return;
    }

    this.enregistrement = true;

    if (this.modeModification) {
      this.medecinService
        .modifierMedecin(medecin.id, medecin)
        .subscribe({
          next: (medecinModifie) => {
            this.message = 'Médecin modifié avec succès.';
            this.modeFormulaire = false;
            this.modeModification = false;
            this.enregistrement = false;
            this.mettreAJourMedecin(medecinModifie);
          },
          error: (error) => {
            console.error('Erreur modification médecin :', error);
            this.erreur = this.extraireMessageErreurMedecin(error, medecin.email);
            this.enregistrement = false;
          }
        });

      return;
    }

    const { id, ...donnees } = medecin;
    const nouveauMedecin: NouveauMedecin = donnees;

    this.medecinService.ajouterMedecin(nouveauMedecin).subscribe({
      next: (medecinCree) => {
        this.message =
          `Médecin ajouté avec succès. Identifiant : ${medecinCree.id}`;

        this.modeFormulaire = false;
        this.modeModification = false;
        this.enregistrement = false;

        this.medecins = [medecinCree, ...this.medecins];
      },
      error: (error) => {
        console.error('Erreur création médecin :', error);
        this.erreur = this.extraireMessageErreurMedecin(error, medecin.email);
        this.enregistrement = false;
      }
    });
  }

  changerStatut(medecin: Medecin): void {
    this.erreur = '';
    this.message = '';

    const requete = medecin.actif
      ? this.medecinService.desactiverMedecin(medecin.id)
      : this.medecinService.activerMedecin(medecin.id);

    requete.subscribe({
      next: (medecinModifie) => {
        this.message = medecin.actif
          ? 'Médecin désactivé avec succès.'
          : 'Médecin activé avec succès.';

        this.mettreAJourMedecin(medecinModifie);
      },
      error: (error) => {
        console.error('Erreur changement statut :', error);
        this.erreur =
          'Erreur lors du changement de statut du médecin.';
      }
    });
  }

  private mettreAJourMedecin(medecinModifie: Medecin): void {
    const index = this.medecins.findIndex(
      medecin => medecin.id === medecinModifie.id
    );

    if (index !== -1) {
      this.medecins[index] = medecinModifie;
    }
  }

  supprimerMedecin(medecin: Medecin): void {
    const confirmation = confirm(
      `Voulez-vous supprimer le médecin ${medecin.prenom} ${medecin.nom} ?`
    );

    if (!confirmation) {
      return;
    }

    this.erreur = '';
    this.message = '';

    this.medecinService.supprimerMedecin(medecin.id).subscribe({
      next: () => {
        this.message = 'Médecin supprimé avec succès.';

        this.medecins = this.medecins.filter(
          m => m.id !== medecin.id
        );

        if (this.medecinSelectionne?.id === medecin.id) {
          this.fermerDetails();
        }
      },
      error: (error) => {
        console.error('Erreur suppression médecin :', error);
        this.erreur = 'Erreur lors de la suppression du médecin.';
      }
    });
  }

  afficherDetails(medecin: Medecin): void {
    this.medecinSelectionne = medecin;
  }

  fermerDetails(): void {
    this.medecinSelectionne = null;
  }
}