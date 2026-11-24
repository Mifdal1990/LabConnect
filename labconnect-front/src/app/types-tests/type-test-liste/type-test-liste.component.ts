
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import {
  TypeTest,
  TypeTestService
} from '../../services/type-test.service';

@Component({
  selector: 'app-type-test-liste',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './type-test-liste.component.html',
  styleUrl: './type-test-liste.component.css'
})
export class TypeTestListeComponent implements OnInit {

  private typeTestService = inject(TypeTestService);

  typesTests: TypeTest[] = [];
  typesTestsFiltres: TypeTest[] = [];

  recherche = '';

  chargement = false;
  enregistrement = false;

  afficherModal = false;
  modeModification = false;

  message = '';
  erreur = '';

  typeTestSelectionne: TypeTest = this.nouveauTypeTest();

  ngOnInit(): void {
    this.chargerTypesTests();
  }

  nouveauTypeTest(): TypeTest {
    return {
      id: '',
      code: '',
      intitule: '',
      description: '',
      delaiExecutionHeures: null,
      instructionsPrelevement: ''
    };
  }

  chargerTypesTests(): void {

    this.chargement = true;
    this.erreur = '';

    this.typeTestService.getTousLesTypesTests().subscribe({

      next: (data) => {

        this.typesTests = data || [];

        this.appliquerRecherche();

        this.chargement = false;
      },

      error: (error) => {

        this.chargement = false;

        this.erreur = this.extraireErreur(
          error,
          'Impossible de charger les types de tests.'
        );
      }
    });
  }

  appliquerRecherche(): void {

    const terme = this.recherche.trim().toLowerCase();

    if (!terme) {
      this.typesTestsFiltres = [...this.typesTests];
      return;
    }

    this.typesTestsFiltres = this.typesTests.filter(test =>

      (test.id || '').toLowerCase().includes(terme) ||

      (test.code || '').toLowerCase().includes(terme) ||

      (test.intitule || '').toLowerCase().includes(terme) ||

      (test.description || '').toLowerCase().includes(terme)
    );
  }

  ouvrirAjout(): void {

    this.modeModification = false;

    this.typeTestSelectionne = this.nouveauTypeTest();

    this.message = '';
    this.erreur = '';

    this.afficherModal = true;
  }

  ouvrirModification(test: TypeTest): void {

    this.modeModification = true;

    this.typeTestSelectionne = {
      id: test.id,
      code: test.code,
      intitule: test.intitule,
      description: test.description || '',
      delaiExecutionHeures: test.delaiExecutionHeures,
      instructionsPrelevement: test.instructionsPrelevement || ''
    };

    this.message = '';
    this.erreur = '';

    this.afficherModal = true;
  }

  fermerModal(): void {

    if (this.enregistrement) {
      return;
    }

    this.afficherModal = false;

    this.typeTestSelectionne = this.nouveauTypeTest();
  }

  enregistrer(): void {

    this.erreur = '';
    this.message = '';

    const test = this.typeTestSelectionne;

    if (!test.id?.trim()) {
      this.erreur = "L'identifiant est obligatoire.";
      return;
    }

    if (!test.code?.trim()) {
      this.erreur = 'Le code du test est obligatoire.';
      return;
    }

    if (!test.intitule?.trim()) {
      this.erreur = "L'intitulé du test est obligatoire.";
      return;
    }

    if (
      test.delaiExecutionHeures !== null &&
      (
        !Number.isFinite(test.delaiExecutionHeures) ||
        test.delaiExecutionHeures < 0
      )
    ) {
      this.erreur = "Le délai d'exécution doit être positif.";
      return;
    }

    const donnees: TypeTest = {
      ...test,
      id: test.id.trim(),
      code: test.code.trim(),
      intitule: test.intitule.trim(),
      description: test.description?.trim() || null,
      delaiExecutionHeures: test.delaiExecutionHeures,
      instructionsPrelevement:
        test.instructionsPrelevement?.trim() || null
    };

    this.enregistrement = true;

    const requete = this.modeModification
      ? this.typeTestService.modifierTypeTest(
          donnees.id,
          donnees
        )
      : this.typeTestService.creerTypeTest(donnees);

    requete.subscribe({

      next: () => {

        this.enregistrement = false;

        this.afficherModal = false;

        this.message = this.modeModification
          ? 'Type de test modifié avec succès.'
          : 'Type de test ajouté avec succès.';

        this.chargerTypesTests();
      },

      error: (error: HttpErrorResponse) => {

        this.enregistrement = false;

        this.erreur = this.extraireErreur(
          error,
          "Une erreur est survenue lors de l'enregistrement."
        );
      }
    });
  }

  supprimer(test: TypeTest): void {

    const confirmation = window.confirm(
      `Voulez-vous vraiment supprimer le type de test "${test.intitule}" (${test.code}) ?`
    );

    if (!confirmation) {
      return;
    }

    this.erreur = '';
    this.message = '';

    this.typeTestService.supprimerTypeTest(test.id).subscribe({

      next: () => {

        this.message = 'Type de test supprimé avec succès.';

        this.chargerTypesTests();
      },

      error: (error: HttpErrorResponse) => {

        this.erreur = this.extraireErreur(
          error,
          'Impossible de supprimer ce type de test.'
        );
      }
    });
  }

  get nombreTypesTests(): number {
    return this.typesTests.length;
  }

  get nombreTypesFiltres(): number {
    return this.typesTestsFiltres.length;
  }

  get delaiMoyen(): number {

    const delais = this.typesTests
      .map(test => test.delaiExecutionHeures)
      .filter((delai): delai is number =>
        delai !== null &&
        delai !== undefined &&
        Number.isFinite(delai)
      );

    if (delais.length === 0) {
      return 0;
    }

    return Math.round(
      delais.reduce((total, delai) => total + delai, 0) /
      delais.length
    );
  }

  private extraireErreur(
    error: HttpErrorResponse,
    messageParDefaut: string
  ): string {

    const body = error.error;

    if (typeof body === 'string' && body.trim()) {
      return body;
    }

    if (body && typeof body === 'object') {

      return body.message ||
        body.error ||
        body.detail ||
        messageParDefaut;
    }

    if (error.status === 0) {
      return 'Impossible de contacter le serveur. Vérifiez le backend et la connexion HTTPS.';
    }

    if (error.status === 404) {
      return 'La ressource demandée est introuvable.';
    }

    return messageParDefaut;
  }
}
