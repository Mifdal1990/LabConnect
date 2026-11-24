import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { concatMap, map, of, switchMap } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { getApiBaseUrl } from '../config/api.config';
import { AuthService } from '../services/auth.service';
import {
  RapportAnalyse,
  RapportAnalysePayload,
  RapportAnalyseService,
  ResultatAnalyse
} from '../services/rapport-analyse.service';

@Component({
  selector: 'app-rapports-analyse',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './rapports-analyse.component.html',
  styleUrls: ['./rapports-analyse.component.css']
})
export class RapportsAnalyseComponent implements OnInit {

  private readonly service = inject(RapportAnalyseService);
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  rapports: RapportAnalyse[] = [];
  resultatsDisponibles: ResultatAnalyse[] = [];
  resultatsDuRapport: ResultatAnalyse[] = [];

  // --- RECHERCHE RAPIDE DANS LES RÉSULTATS (ex: 001, 1, RES-001, Cholestérol) ---
  rechercheResultat = '';

  get resultatsFiltres(): ResultatAnalyse[] {
    const brut = String(this.rechercheResultat ?? '').trim().toLowerCase();
    if (!brut) {
      return this.resultatsDisponibles;
    }

    const sansPrefixe = brut.replace(/^res-?/i, '').trim();
    const estChiffres = /^\d+$/.test(sansPrefixe);
    const numeroPad3 = estChiffres ? sansPrefixe.padStart(3, '0') : '';
    const numeroSansZero = estChiffres ? String(Number(sansPrefixe)) : '';

    return this.resultatsDisponibles.filter(resultat => {
      const candidats = [
        String(resultat.id ?? ''),
        String(resultat.demande?.id ?? ''),
        String(resultat.demande?.reference ?? ''),
        String(resultat.typeTest?.nom ?? ''),
        String(resultat.typeTest?.libelle ?? ''),
        String(resultat.typeTest?.intitule ?? ''),
        String(resultat.typeTest?.code ?? ''),
        this.libelleResultat(resultat)
      ]
        .join(' ')
        .toLowerCase();

      if (candidats.includes(brut)) {
        return true;
      }

      if (estChiffres) {
        return (
          candidats.includes(`res-${numeroPad3}`) ||
          candidats.includes(`res-${sansPrefixe}`) ||
          candidats.includes(`res-${numeroSansZero}`) ||
          candidats.includes(numeroPad3) ||
          candidats.includes(numeroSansZero)
        );
      }

      return false;
    });
  }

  chargement = false;
  chargementResultats = false;
  enregistrement = false;
  suppressionEnCours = false;

  erreur = '';
  message = '';

  formulaireVisible = false;
  modeModification = false;

  private suppressionId: string | null = null;

  formulaire = this.nouveauFormulaire();

  get nombreBrouillons(): number {
    return this.rapports.filter(
      rapport => rapport.statut === 'BROUILLON'
    ).length;
  }

  get nombreEnCours(): number {
    return this.rapports.filter(
      rapport => rapport.statut === 'EN_COURS'
    ).length;
  }

  get nombreTermines(): number {
    return this.rapports.filter(
      rapport =>
        rapport.statut === 'TERMINE' ||
        rapport.statut === 'VALIDE' ||
        rapport.statut === 'ARCHIVE'
    ).length;
  }

  private nouveauFormulaire() {
    return {
      id: '',
      resultatId: '',
      demandeId: '',
      conclusion: '',
      commentaire: ''
    };
  }

  ngOnInit(): void {
    this.chargerRapports();
  }

  private getLaboratoireIdsDuPersonnelConnecte() {
    const user = this.authService.getCurrentUser();
    if (!user?.id) {
      return of<string[]>([]);
    }

    const baseUrl = getApiBaseUrl();
    return this.http
      .get<Record<string, unknown>>(`${baseUrl}/personnels-laboratoire/${encodeURIComponent(user.id)}`, {
        withCredentials: true
      })
      .pipe(
        map(perso => {
          const rawListe = perso?.['laboratoires'];
          const liste = Array.isArray(rawListe) ? rawListe : [];
          return liste
            .map((labo: unknown) => {
              if (!labo || typeof labo !== 'object') {
                return '';
              }
              const obj = labo as Record<string, unknown>;
              return String(obj['id'] ?? obj['laboratoire_id'] ?? '')
                .trim()
                .toLowerCase();
            })
            .filter(Boolean);
        }),
        catchError(() => of<string[]>([]))
      );
  }

  appliquerPrefixeRes(): void {
    const actuel = String(this.rechercheResultat ?? '').trim();
    if (!actuel.toUpperCase().startsWith('RES-')) {
      this.rechercheResultat = `RES-${actuel}`;
    }
  }

  effacerRechercheResultat(): void {
    this.rechercheResultat = '';
  }

  selectionnerPremierResultatFiltre(): void {
    const premier = this.resultatsFiltres[0];
    if (premier && premier.id != null) {
      this.formulaire.resultatId = String(premier.id);
      this.selectionnerResultat();
    }
  }

  // =====================================================
  // CHARGEMENT DES RAPPORTS
  // =====================================================

  chargerRapports(): void {
    if (this.chargement) {
      return;
    }

    this.chargement = true;
    this.erreur = '';

    this.getLaboratoireIdsDuPersonnelConnecte().subscribe(laboIdsUser => {
      this.service.getTousLesRapports().subscribe({
        next: rapports => {
          const liste = Array.isArray(rapports) ? rapports : [];

          this.rapports = liste.filter(rapport => {
            if (!rapport) {
              return false;
            }
            if (laboIdsUser.length === 0) {
              return true;
            }
            const demande = rapport.demande as Record<string, unknown> | undefined;
            const laboObj = demande?.['laboratoire'] as Record<string, unknown> | undefined;
            const laboDemandeId = String(
              laboObj?.['id'] ??
              demande?.['laboratoireId'] ??
              demande?.['laboratoire_id'] ??
              ''
            )
              .trim()
              .toLowerCase();

            return laboIdsUser.includes(laboDemandeId);
          });

          this.chargement = false;
        },

        error: err => {
          this.erreur = this.messageErreur(err);
          this.chargement = false;
        }
      });
    });
  }

  // =====================================================
  // CRÉATION
  // =====================================================

  ouvrirCreation(): void {
    if (this.enregistrement || this.suppressionEnCours) {
      return;
    }

    this.formulaire = this.nouveauFormulaire();
    this.rechercheResultat = '';
    this.resultatsDisponibles = [];
    this.resultatsDuRapport = [];

    this.modeModification = false;
    this.formulaireVisible = true;

    this.erreur = '';
    this.message = '';

    this.chargerResultatsDisponibles();
  }

  fermerFormulaire(): void {
    if (this.enregistrement) {
      return;
    }

    this.formulaireVisible = false;
    this.modeModification = false;
    this.formulaire = this.nouveauFormulaire();
    this.rechercheResultat = '';

    this.resultatsDisponibles = [];
    this.resultatsDuRapport = [];

    this.erreur = '';
    this.message = '';
    this.chargementResultats = false;
  }

  // =====================================================
  // CHARGEMENT ET FILTRAGE DES RÉSULTATS
  // =====================================================

  private chargerResultatsDisponibles(): void {

    this.chargementResultats = true;
    this.erreur = '';
    this.resultatsDisponibles = [];

    this.service.getTousLesResultats().subscribe({

      next: resultats => {

        const liste: ResultatAnalyse[] =
          Array.isArray(resultats) ? resultats : [];

        this.resultatsDisponibles = liste.filter(resultat => {

          const rapport = resultat.rapport;

          const rapportId =
            typeof rapport === 'string'
              ? rapport
              : rapport?.id;

          return !rapportId;
        });

        this.chargementResultats = false;

        console.log(
          'Résultats disponibles pour la création des rapports :',
          this.resultatsDisponibles
        );
      },

      error: err => {

        console.error(
          'Erreur lors du chargement des résultats :',
          err
        );

        this.resultatsDisponibles = [];
        this.chargementResultats = false;
        this.erreur = this.messageErreur(err);
      }
    });
  }

  selectionnerResultat(): void {

    const resultatId = this.formulaire.resultatId.trim();

    this.erreur = '';
    this.message = '';

    this.formulaire.demandeId = '';
    this.resultatsDuRapport = [];

    if (!resultatId) {
      return;
    }

    const resultat = this.resultatsDisponibles.find(
      item => String(item.id) === resultatId
    );

    if (!resultat) {
      this.erreur = 'Le résultat sélectionné est introuvable.';
      return;
    }

    const demandeId = resultat.demande?.id;

    if (!demandeId) {
      this.erreur =
        'Ce résultat ne possède pas de demande associée.';
      return;
    }

    this.formulaire.demandeId = String(demandeId);
    this.resultatsDuRapport = [resultat];
  }

  // =====================================================
  // MODIFICATION
  // =====================================================

  modifierRapport(rapport: RapportAnalyse): void {

    if (
      this.enregistrement ||
      this.suppressionEnCours ||
      rapport.statut === 'VALIDE' ||
      rapport.statut === 'ARCHIVE'
    ) {
      return;
    }

    this.formulaire = {
      id: rapport.id,
      resultatId: '',
      demandeId: rapport.demande?.id ?? '',
      conclusion: rapport.conclusion ?? '',
      commentaire: rapport.commentaire ?? ''
    };

    this.rechercheResultat = '';
    this.modeModification = true;
    this.formulaireVisible = true;

    this.erreur = '';
    this.message = '';

    this.resultatsDisponibles = [];
    this.resultatsDuRapport = [];

    this.chargerResultatsRapport(rapport.id);
  }

  private chargerResultatsRapport(rapportId: string): void {

    this.chargementResultats = true;

    this.service.getResultatsParRapport(rapportId).subscribe({

      next: resultats => {

        this.resultatsDuRapport = Array.isArray(resultats)
          ? resultats
          : [];

        this.chargementResultats = false;
      },

      error: err => {

        this.resultatsDuRapport = [];
        this.chargementResultats = false;
        this.erreur = this.messageErreur(err);
      }
    });
  }

  // =====================================================
  // LIBELLÉS ET STATUTS
  // =====================================================

  libelleResultat(resultat: ResultatAnalyse): string {

    const type =
      resultat.typeTest?.nom ??
      resultat.typeTest?.libelle ??
      resultat.typeTest?.intitule ??
      resultat.typeTest?.code ??
      resultat.typeTest?.id ??
      'Test non renseigné';

    const valeur =
      resultat.valeur == null ||
      String(resultat.valeur).trim() === ''
        ? 'Valeur non renseignée'
        : String(resultat.valeur);

    const unite = resultat.unite
      ? ` ${resultat.unite}`
      : '';

    const anormal = resultat.anormal === true
      ? ' — Anormal'
      : '';

    return `${resultat.id} | ${type} | ${valeur}${unite}${anormal}`;
  }

  libelleDemande(rapport: RapportAnalyse): string {

    return rapport.demande?.reference
      ? `${rapport.demande.id} — ${rapport.demande.reference}`
      : rapport.demande?.id ?? '—';
  }

  classeStatut(statut?: string | null): string {

    switch (statut) {

      case 'BROUILLON':
        return 'statut-brouillon';

      case 'EN_COURS':
        return 'statut-en-cours';

      case 'TERMINE':
        return 'statut-termine';

      case 'VALIDE':
        return 'statut-valide';

      case 'ARCHIVE':
        return 'statut-archive';

      default:
        return 'statut-inconnu';
    }
  }

  // =====================================================
  // ENREGISTREMENT
  // =====================================================

  enregistrer(): void {

    if (this.enregistrement || this.suppressionEnCours) {
      return;
    }

    this.erreur = '';
    this.message = '';

    const conclusion = this.formulaire.conclusion.trim();
    const commentaire = this.formulaire.commentaire.trim();

    if (!conclusion) {
      this.erreur =
        'La conclusion du rapport est obligatoire.';
      return;
    }

    const rapportId = this.formulaire.id.trim();

    if (this.modeModification) {

      if (!rapportId) {
        this.erreur =
          'Identifiant du rapport introuvable.';
        return;
      }

      this.enregistrement = true;

      this.service.modifierRapport(rapportId, {
        conclusion,
        commentaire
      }).subscribe({

        next: () => {

          this.message =
            'Rapport modifié avec succès.';

          this.formulaireVisible = false;
          this.enregistrement = false;

          this.chargerRapports();
        },

        error: err => {

          this.erreur = this.messageErreur(err);
          this.enregistrement = false;
        }
      });

      return;
    }

    const resultatId = this.formulaire.resultatId.trim();
    const demandeId = this.formulaire.demandeId.trim();

    if (!resultatId) {
      this.erreur =
        'Veuillez sélectionner un résultat.';
      return;
    }

    if (!demandeId) {
      this.erreur =
        'La demande associée au résultat est introuvable.';
      return;
    }

    const resultatSelectionne = this.resultatsDisponibles.find(
      resultat => String(resultat.id) === resultatId
    );

    if (!resultatSelectionne) {
      this.erreur =
        'Le résultat sélectionné est indisponible.';
      return;
    }

    if (
      typeof crypto === 'undefined' ||
      typeof crypto.randomUUID !== 'function'
    ) {
      this.erreur =
        'Impossible de générer un identifiant de rapport dans ce navigateur.';
      return;
    }

    const nouveauRapport: RapportAnalysePayload = {
      id: crypto.randomUUID(),
      demande: {
        id: demandeId
      },
      conclusion,
      commentaire,
      statut: 'BROUILLON'
    };

    this.enregistrement = true;

    this.service.getResultatParId(resultatId).pipe(

      switchMap(resultat => {

        if (
          !resultat.demande?.id ||
          String(resultat.demande.id) !== String(demandeId)
        ) {
          throw new Error(
            'La demande associée au résultat ne correspond plus. Rechargez la page.'
          );
        }

        const rapportAssocie = resultat.rapport;

        const rapportIdExistant =
          typeof rapportAssocie === 'string'
            ? rapportAssocie
            : rapportAssocie?.id;

        if (rapportIdExistant) {
          throw new Error(
            `Ce résultat est déjà associé au rapport ${rapportIdExistant}.`
          );
        }

        return this.service.creerRapport(nouveauRapport).pipe(

          concatMap(rapportCree => {

            if (!rapportCree?.id) {
              throw new Error(
                'Le rapport a été créé, mais le serveur n’a pas retourné son identifiant.'
              );
            }

            return this.service.associerResultatAuRapport(
              resultatId,
              rapportCree.id
            ).pipe(
              map(() => rapportCree)
            );
          })
        );
      })

    ).subscribe({

      next: () => {

        this.message =
          'Rapport créé et résultat associé avec succès.';

        this.formulaireVisible = false;
        this.enregistrement = false;

        this.chargerRapports();
      },

      error: err => {

        this.erreur = this.messageErreur(err);
        this.enregistrement = false;

        this.chargerRapports();
      }
    });
  }

  // =====================================================
  // CHANGEMENT DE STATUT
  // =====================================================

  changerStatut(
    rapport: RapportAnalyse,
    statut: string
  ): void {

    if (this.suppressionEnCours || this.enregistrement) {
      return;
    }

    this.erreur = '';
    this.message = '';

    this.service.changerStatut(
      rapport.id,
      statut
    ).subscribe({

      next: () => {

        this.message =
          `Statut du rapport changé en ${statut}.`;

        this.chargerRapports();
      },

      error: err => {

        this.erreur = this.messageErreur(err);
      }
    });
  }

  // =====================================================
  // VALIDATION
  // =====================================================

  validerRapport(rapport: RapportAnalyse): void {

    if (this.suppressionEnCours || this.enregistrement) {
      return;
    }

    if (
      !window.confirm(
        `Valider le rapport ${rapport.id} ?`
      )
    ) {
      return;
    }

    this.erreur = '';
    this.message = '';

    this.service.validerRapport(rapport.id).subscribe({

      next: () => {

        this.message =
          'Rapport validé avec succès.';

        this.chargerRapports();
      },

      error: err => {

        this.erreur = this.messageErreur(err);
      }
    });
  }

  // =====================================================
  // ARCHIVAGE
  // =====================================================

  archiverRapport(rapport: RapportAnalyse): void {

    if (this.suppressionEnCours || this.enregistrement) {
      return;
    }

    if (
      !window.confirm(
        `Archiver le rapport ${rapport.id} ?`
      )
    ) {
      return;
    }

    this.erreur = '';
    this.message = '';

    this.service.archiverRapport(rapport.id).subscribe({

      next: () => {

        this.message =
          'Rapport archivé avec succès.';

        this.chargerRapports();
      },

      error: err => {

        this.erreur = this.messageErreur(err);
      }
    });
  }

  // =====================================================
  // SUPPRESSION
  // =====================================================

  supprimerRapport(rapport: RapportAnalyse): void {

    if (this.suppressionEnCours || this.enregistrement) {
      return;
    }

    if (!rapport || !rapport.id) {
      this.erreur =
        'Impossible de supprimer : identifiant du rapport introuvable.';
      this.message = '';
      return;
    }

    if (
      rapport.statut === 'VALIDE' ||
      rapport.statut === 'ARCHIVE'
    ) {
      this.erreur =
        'La suppression des rapports validés ou archivés est interdite.';
      this.message = '';
      return;
    }

    const confirmation = window.confirm(
      `Voulez-vous vraiment supprimer le rapport ${rapport.id} ?`
    );

    if (!confirmation) {
      return;
    }

    this.erreur = '';
    this.message = '';

    this.suppressionEnCours = true;
    this.suppressionId = rapport.id;

    this.service.supprimerRapport(rapport.id).subscribe({

      next: () => {

        this.rapports = this.rapports.filter(
          element => element.id !== rapport.id
        );

        this.message =
          'Rapport supprimé avec succès.';

        this.suppressionEnCours = false;
        this.suppressionId = null;

        this.chargerRapports();
      },

      error: (err: unknown) => {

        this.suppressionEnCours = false;
        this.suppressionId = null;

        this.erreur = this.messageErreur(err);

        console.error(
          'Erreur lors de la suppression du rapport :',
          err
        );
      }
    });
  }

  // =====================================================
  // GESTION DES ERREURS HTTP
  // =====================================================

  private messageErreur(err: unknown): string {

    const erreur = err as {
      error?: {
        message?: string;
        detail?: string;
        error?: string;
      } | string;
      message?: string;
      status?: number;
    };

    const serveur =
      typeof erreur.error === 'string'
        ? erreur.error
        : erreur.error?.message ??
          erreur.error?.detail ??
          erreur.error?.error;

    if (serveur) {
      return serveur;
    }

    switch (erreur.status) {

      case 0:
        return 'Backend inaccessible. Vérifiez Spring Boot sur le port 8084.';

      case 400:
        return 'Requête invalide. Vérifiez les données envoyées au serveur.';

      case 401:
        return 'Session expirée. Veuillez vous reconnecter.';

      case 403:
        return 'Accès refusé par Spring Security.';

      case 404:
        return 'Rapport introuvable ou route de suppression inexistante.';

      case 409:
        return 'Suppression impossible : le rapport est peut-être encore utilisé par d’autres données.';

      case 500:
        return 'Erreur interne du serveur. Consultez la console Spring Boot.';

      default:
        return erreur.message ??
          `Une erreur est survenue (HTTP ${erreur.status ?? 'inconnu'}).`;
    }
  }
}