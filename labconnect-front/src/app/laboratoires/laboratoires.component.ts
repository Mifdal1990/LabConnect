
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { switchMap } from 'rxjs';

import {
  Laboratoire,
  LaboratoireForm,
  LaboratoireService,
  TypeTest
} from '../services/laboratoire.service';

@Component({
  selector: 'app-laboratoires',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './laboratoires.component.html',
  styleUrls: ['./laboratoires.component.css']
})
export class LaboratoiresComponent implements OnInit {

  laboratoires: Laboratoire[] = [];
  typesTests: TypeTest[] = [];
  typesTestsSelectionnes: string[] = [];

  recherche = '';
  filtreStatut = 'TOUS';

  chargement = false;
  chargementTypesTests = false;
  chargementAssociations = false;
  sauvegardeEnCours = false;
  chargementDetails = false;

  modalOuvert = false;
  modalDetailsOuvert = false;
  modeModification = false;

  laboratoireId = '';

  laboratoireDetails: Laboratoire | null = null;
  typesTestsDetails: TypeTest[] = [];

  messageSucces = '';
  messageErreur = '';

  formulaire: LaboratoireForm = this.nouveauFormulaire();

  constructor(
    private laboratoireService: LaboratoireService
  ) {}

  ngOnInit(): void {
    this.chargerLaboratoires();
    this.chargerTypesTests();
  }

  nouveauFormulaire(): LaboratoireForm {
    return {
      nom: '',
      adresse: '',
      localisation: '',
      ville: '',
      telephone: '',
      email: '',
      agrement: '',
      actif: true,
      latitude: null,
      longitude: null
    };
  }

  get laboratoiresFiltres(): Laboratoire[] {
    const terme = this.recherche.trim().toLowerCase();

    return this.laboratoires.filter(laboratoire => {

      const texte = [
        laboratoire.id,
        laboratoire.nom,
        laboratoire.adresse,
        laboratoire.localisation,
        laboratoire.ville,
        laboratoire.telephone,
        laboratoire.email,
        laboratoire.agrement,
        laboratoire.latitude,
        laboratoire.longitude
      ].join(' ').toLowerCase();

      const rechercheOK = texte.includes(terme);

      const statutOK =
        this.filtreStatut === 'TOUS' ||
        (this.filtreStatut === 'ACTIF' && laboratoire.actif) ||
        (this.filtreStatut === 'INACTIF' && !laboratoire.actif);

      return rechercheOK && statutOK;
    });
  }

  get nombreActifs(): number {
    return this.laboratoires.filter(l => l.actif).length;
  }

  get nombreInactifs(): number {
    return this.laboratoires.filter(l => !l.actif).length;
  }

  get nombreTypesSelectionnes(): number {
    return this.typesTestsSelectionnes.length;
  }

  get nombreAvecCoordonnees(): number {
    return this.laboratoires.filter(
      l => l.latitude != null && l.longitude != null
    ).length;
  }

  chargerLaboratoires(): void {
    this.chargement = true;
    this.messageErreur = '';

    this.laboratoireService.obtenirTous().subscribe({
      next: data => {
        this.laboratoires = data || [];
        this.chargement = false;
      },
      error: error => {
        console.error('Erreur chargement laboratoires :', error);
        this.messageErreur = 'Impossible de charger les laboratoires.';
        this.chargement = false;
      }
    });
  }

  chargerTypesTests(): void {
    this.chargementTypesTests = true;

    this.laboratoireService.obtenirTousTypesTests().subscribe({
      next: data => {
        this.typesTests = data || [];
        this.chargementTypesTests = false;
      },
      error: error => {
        console.error('Erreur chargement types de tests :', error);
        this.chargementTypesTests = false;
        this.messageErreur =
          'Impossible de charger les types d’analyses.';
      }
    });
  }

  ouvrirAjout(): void {
    this.modeModification = false;
    this.laboratoireId = '';
    this.formulaire = this.nouveauFormulaire();
    this.typesTestsSelectionnes = [];

    this.messageErreur = '';
    this.messageSucces = '';

    if (this.typesTests.length === 0 && !this.chargementTypesTests) {
      this.chargerTypesTests();
    }

    this.modalOuvert = true;
  }

  ouvrirModification(laboratoire: Laboratoire): void {
    this.modeModification = true;
    this.laboratoireId = laboratoire.id;

    this.formulaire = {
      nom: laboratoire.nom || '',
      adresse: laboratoire.adresse || '',
      localisation: laboratoire.localisation || '',
      ville: laboratoire.ville || '',
      telephone: laboratoire.telephone || '',
      email: laboratoire.email || '',
      agrement: laboratoire.agrement || '',
      actif: laboratoire.actif,
      latitude: laboratoire.latitude ?? null,
      longitude: laboratoire.longitude ?? null
    };

    this.typesTestsSelectionnes = [];
    this.messageErreur = '';
    this.messageSucces = '';
    this.chargementAssociations = true;
    this.modalOuvert = true;

    this.laboratoireService
      .obtenirTypesTestsParLaboratoire(laboratoire.id)
      .subscribe({
        next: types => {
          this.typesTestsSelectionnes = (types || []).map(
            type => type.id
          );
          this.chargementAssociations = false;
        },
        error: error => {
          console.error('Erreur récupération analyses :', error);
          this.chargementAssociations = false;
          this.messageErreur =
            'Impossible de récupérer les analyses associées à ce laboratoire.';
        }
      });
  }

  fermerModal(): void {
    if (this.sauvegardeEnCours) {
      return;
    }

    this.modalOuvert = false;
    this.messageErreur = '';
  }

  fermerDetails(): void {
    this.modalDetailsOuvert = false;
    this.laboratoireDetails = null;
    this.typesTestsDetails = [];
    this.chargementDetails = false;
  }

  estTypeSelectionne(typeTestId: string): boolean {
    return this.typesTestsSelectionnes.includes(typeTestId);
  }

  basculerTypeTest(typeTestId: string, selectionne: boolean): void {
    if (selectionne) {
      if (!this.typesTestsSelectionnes.includes(typeTestId)) {
        this.typesTestsSelectionnes = [
          ...this.typesTestsSelectionnes,
          typeTestId
        ];
      }
    } else {
      this.typesTestsSelectionnes =
        this.typesTestsSelectionnes.filter(id => id !== typeTestId);
    }
  }

  toutSelectionner(): void {
    this.typesTestsSelectionnes = this.typesTests.map(type => type.id);
  }

  toutDeselectionner(): void {
    this.typesTestsSelectionnes = [];
  }

  enregistrer(): void {
    this.messageErreur = '';
    this.messageSucces = '';

    const nom = this.formulaire.nom?.trim() || '';
    const email = this.formulaire.email?.trim() || '';

    if (!nom) {
      this.messageErreur = 'Le nom du laboratoire est obligatoire.';
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.messageErreur = 'Veuillez saisir une adresse email valide.';
      return;
    }

    const latitude = this.formulaire.latitude;
    const longitude = this.formulaire.longitude;

    if (
      latitude != null &&
      (latitude < -90 || latitude > 90)
    ) {
      this.messageErreur = 'La latitude doit être comprise entre -90 et 90.';
      return;
    }

    if (
      longitude != null &&
      (longitude < -180 || longitude > 180)
    ) {
      this.messageErreur = 'La longitude doit être comprise entre -180 et 180.';
      return;
    }

    if ((latitude == null) !== (longitude == null)) {
      this.messageErreur =
        'Veuillez renseigner les deux coordonnées GPS ou laisser les deux vides.';
      return;
    }

    if (this.chargementAssociations || this.chargementTypesTests) {
      this.messageErreur =
        'Veuillez attendre la fin du chargement des données.';
      return;
    }

    const donnees: LaboratoireForm = {
      ...this.formulaire,
      nom,
      adresse: this.formulaire.adresse?.trim() || '',
      localisation: this.formulaire.localisation?.trim() || '',
      ville: this.formulaire.ville?.trim() || '',
      telephone: this.formulaire.telephone?.trim() || '',
      email,
      agrement: this.formulaire.agrement?.trim() || '',
      latitude: latitude == null ? null : Number(latitude),
      longitude: longitude == null ? null : Number(longitude)
    };

    const typesIds = [...this.typesTestsSelectionnes];
    const estModification = this.modeModification;
    const id = this.laboratoireId;

    this.sauvegardeEnCours = true;

    const operation = estModification
      ? this.laboratoireService
          .modifier(id, donnees)
          .pipe(
            switchMap(() =>
              this.laboratoireService.modifierTypesTests(id, typesIds)
            )
          )
      : this.laboratoireService.creerAvecTypesTests({
          laboratoire: donnees,
          typesTestsIds: typesIds
        });

    operation.subscribe({
      next: () => {
        this.sauvegardeEnCours = false;
        this.modalOuvert = false;

        this.messageSucces = estModification
          ? 'Laboratoire et analyses associés modifiés avec succès.'
          : 'Laboratoire créé avec succès.';

        this.chargerLaboratoires();
      },
      error: error => {
        console.error('Erreur enregistrement laboratoire :', error);
        this.sauvegardeEnCours = false;
        this.messageErreur =
          error.error?.message ||
          'Erreur lors de l’enregistrement du laboratoire.';
      }
    });
  }

  afficherDetails(laboratoire: Laboratoire): void {
    this.laboratoireDetails = laboratoire;
    this.typesTestsDetails = [];
    this.chargementDetails = true;
    this.modalDetailsOuvert = true;
    this.messageErreur = '';

    this.laboratoireService
      .obtenirTypesTestsParLaboratoire(laboratoire.id)
      .subscribe({
        next: types => {
          this.typesTestsDetails = types || [];
          this.chargementDetails = false;
        },
        error: error => {
          console.error('Erreur chargement détails :', error);
          this.chargementDetails = false;
          this.messageErreur =
            'Impossible de charger les analyses de ce laboratoire.';
        }
      });
  }

  changerStatut(laboratoire: Laboratoire): void {
    const confirmation = confirm(
      laboratoire.actif
        ? `Désactiver ${laboratoire.nom} ?`
        : `Activer ${laboratoire.nom} ?`
    );

    if (!confirmation) {
      return;
    }

    const operation = laboratoire.actif
      ? this.laboratoireService.desactiver(laboratoire.id)
      : this.laboratoireService.activer(laboratoire.id);

    operation.subscribe({
      next: () => {
        this.messageSucces = laboratoire.actif
          ? 'Laboratoire désactivé.'
          : 'Laboratoire activé.';

        this.chargerLaboratoires();
      },
      error: error => {
        console.error(error);
        this.messageErreur = 'Impossible de modifier le statut.';
      }
    });
  }

  supprimer(laboratoire: Laboratoire): void {
    const confirmation = confirm(
      `Voulez-vous vraiment supprimer ${laboratoire.nom} ?`
    );

    if (!confirmation) {
      return;
    }

    this.laboratoireService.supprimer(laboratoire.id).subscribe({
      next: () => {
        this.messageSucces = 'Laboratoire supprimé avec succès.';
        this.chargerLaboratoires();
      },
      error: error => {
        console.error(error);
        this.messageErreur =
          error.error?.message ||
          'Impossible de supprimer ce laboratoire.';
      }
    });
  }

  obtenirLienGoogleMaps(laboratoire: Laboratoire): string | null {
    if (
      laboratoire.latitude == null ||
      laboratoire.longitude == null
    ) {
      return null;
    }

    return `https://www.google.com/maps?q=${laboratoire.latitude},${laboratoire.longitude}`;
  }

  ouvrirGoogleMaps(laboratoire: Laboratoire): void {
    const url = this.obtenirLienGoogleMaps(laboratoire);

    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }
}
