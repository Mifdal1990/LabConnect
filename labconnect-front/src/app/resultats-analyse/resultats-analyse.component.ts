import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { finalize, of, switchMap, map, catchError } from 'rxjs';

import {
  DocumentResultat,
  IdType,
  RapportReference,
  ResultatAnalyse,
  ResultatAnalysePayload,
  ResultatAnalyseService
} from '../services/resultat-analyse.service';

interface DemandeOption {
  id: IdType;
  reference?: string;
  numero?: string;
  code?: string;
  laboratoire?: {
    id?: IdType;
    nom?: string;
  } | null;
  tests?: TypeTestOption[];
  typesTests?: TypeTestOption[];
  typeTests?: TypeTestOption[];
  [key: string]: any;
}

interface TypeTestOption {
  id: IdType;
  nom?: string;
  libelle?: string;
  code?: string;
  typeTest?: TypeTestOption;
  [key: string]: any;
}

@Component({
  selector: 'app-resultats-analyse',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './resultats-analyse.component.html',
  styleUrls: ['./resultats-analyse.component.css']
})
export class ResultatsAnalyseComponent implements OnInit {
  private readonly service = inject(ResultatAnalyseService);
  private readonly http = inject(HttpClient);

  private readonly baseUrl =
    `${window.location.protocol}//${window.location.hostname}:8084/api`;

  private readonly apiDemandes = `${this.baseUrl}/demandes`;
  private readonly apiPersonnelLabo = `${this.baseUrl}/personnel-laboratoire`;

  private utilisateurConnecte: any = null;
  roleUtilisateur = '';

  // --- LABORATOIRE DU PERSONNEL CONNECTÉ ---
  private laboratoireConnecteId = '';
  private laboratoireConnecteNom = '';
  private filtreLaboActif = false;

  get estPersonnelLaboratoire(): boolean {
    const role = this.roleUtilisateur.toUpperCase().replace(/^ROLE_/, '');
    return [
      'PERSONNEL_LABORATOIRE',
      'PERSONNEL_LABO',
      'TECHNICIEN_LABORATOIRE',
      'BIOLOGISTE',
      'LABO'
    ].some(r => role.includes(r));
  }

  resultats: ResultatAnalyse[] = [];
  demandes: DemandeOption[] = [];
  typesTests: TypeTestOption[] = [];

  // --- RECHERCHE RAPIDE PAR NUMÉRO (ex: 001, 003, 1, DEM-001) ---
  rechercheDemande = '';

  get demandesFiltrees(): DemandeOption[] {
    const brut = String(this.rechercheDemande ?? '').trim().toLowerCase();
    if (!brut) {
      return this.demandes;
    }

    const sansPrefixe = brut.replace(/^dem-?/i, '').trim();
    const estChiffres = /^\d+$/.test(sansPrefixe);
    const numeroPad3 = estChiffres ? sansPrefixe.padStart(3, '0') : '';
    const numeroSansZero = estChiffres ? String(Number(sansPrefixe)) : '';

    return this.demandes.filter(d => {
      const candidats = [
        String(d.id ?? ''),
        String(d.reference ?? ''),
        String(d.numero ?? ''),
        String(d.code ?? ''),
        String(d.laboratoire?.nom ?? ''),
        this.libelleDemande(d)
      ]
        .join(' ')
        .toLowerCase();

      if (candidats.includes(brut)) {
        return true;
      }

      if (estChiffres) {
        return (
          candidats.includes(`dem-${numeroPad3}`) ||
          candidats.includes(`dem-${sansPrefixe}`) ||
          candidats.includes(`dem-${numeroSansZero}`) ||
          candidats.includes(numeroPad3) ||
          candidats.includes(numeroSansZero)
        );
      }

      return false;
    });
  }

  chargement = false;
  chargementDemandes = false;
  chargementTypesTests = false;
  enregistrementEnCours = false;

  erreur = '';
  message = '';
  erreurTypesTests = '';

  formulaireVisible = false;
  modeModification = false;
  formulaire = this.nouveauFormulaire();

  // --- PDF ASSOCIÉ À LA DEMANDE DANS LE FORMULAIRE ---
  fichierPdfFormulaire: File | null = null;
  documentsPdfDemande: DocumentResultat[] = [];
  chargementDocumentsPdf = false;
  importPdfEnCours = false;
  erreurPdfFormulaire = '';
  messagePdfFormulaire = '';

  // --- STATISTIQUES DES RÉSULTATS ---
  get totalResultats(): number {
    return this.resultats.length;
  }

  get resultatsAvecValeur(): number {
    return this.resultats.filter(
      r => r.valeur !== null && r.valeur !== undefined && String(r.valeur).trim() !== ''
    ).length;
  }

  get resultatsAnormaux(): number {
    return this.resultats.filter(r => {
      if (r.anormal === true) return true;
      const interp = String(r.interpretation ?? '').toLowerCase();
      if (
        interp.includes('anormal') ||
        interp.includes('élevé') ||
        interp.includes('eleve') ||
        interp.includes('haut') ||
        interp.includes('bas') ||
        interp.includes('positif')
      ) {
        return true;
      }
      const val = Number(r.valeur);
      if (Number.isFinite(val)) {
        if (r.valeurReferenceMin != null && val < Number(r.valeurReferenceMin)) return true;
        if (r.valeurReferenceMax != null && val > Number(r.valeurReferenceMax)) return true;
      }
      return false;
    }).length;
  }

  get resultatsAssociesRapport(): number {
    return this.resultats.filter(r => {
      if (!r.rapport) return false;
      if (typeof r.rapport === 'string') return r.rapport.trim() !== '';
      return r.rapport.id !== null && r.rapport.id !== undefined && String(r.rapport.id).trim() !== '';
    }).length;
  }

  ngOnInit(): void {
    this.chargerUtilisateurConnecte();
    this.chargerResultats();
    this.chargerDemandes();
  }

  appliquerPrefixeDem(): void {
    const actuel = String(this.rechercheDemande ?? '').trim();
    if (!actuel.toUpperCase().startsWith('DEM-')) {
      this.rechercheDemande = `DEM-${actuel}`;
    }
  }

  effacerRechercheDemande(): void {
    this.rechercheDemande = '';
  }

  selectionnerPremiereDemandeFiltree(): void {
    const premiere = this.demandesFiltrees[0];
    if (premiere && premiere.id != null) {
      this.onDemandeChange(premiere.id);
    }
  }

  private chargerUtilisateurConnecte(): void {
    try {
      const utilisateurSession = sessionStorage.getItem('labconnect_user');
      if (utilisateurSession) {
        this.utilisateurConnecte = JSON.parse(utilisateurSession);
        console.log('Session labconnect_user :', this.utilisateurConnecte);

        this.roleUtilisateur = String(
          this.utilisateurConnecte?.role ??
          this.utilisateurConnecte?.typeUtilisateur ??
          this.utilisateurConnecte?.authorities?.[0]?.authority ??
          this.utilisateurConnecte?.authorities?.[0] ??
          ''
        ).toUpperCase();

        this.extraireInfosLaboDepuisObjet(this.utilisateurConnecte);
      }
    } catch (error) {
      console.error('Erreur de lecture de la session utilisateur :', error);
      this.utilisateurConnecte = null;
      this.roleUtilisateur = '';
      this.laboratoireConnecteId = '';
      this.laboratoireConnecteNom = '';
    }
  }

  private extraireInfosLaboDepuisObjet(source: any): void {
    if (!source) return;

    const laboObj =
      source?.laboratoire ??
      source?.labo ??
      source?.personnelLaboratoire?.laboratoire ??
      source?.personnelLaboratoire?.labo ??
      null;

    const rawLabId =
      laboObj?.id ??
      source?.laboratoireId ??
      source?.laboId ??
      source?.idLaboratoire ??
      source?.personnelLaboratoire?.laboratoireId ??
      source?.personnelLaboratoire?.laboId ??
      '';

    const rawLabNom =
      laboObj?.nom ??
      laboObj?.libelle ??
      laboObj?.designation ??
      source?.laboratoireNom ??
      source?.laboNom ??
      source?.nomLaboratoire ??
      source?.personnelLaboratoire?.laboratoire?.nom ??
      source?.personnelLaboratoire?.labo?.nom ??
      '';

    if (rawLabId !== '' && rawLabId != null) {
      this.laboratoireConnecteId = String(rawLabId).trim();
    }
    if (rawLabNom !== '' && rawLabNom != null) {
      this.laboratoireConnecteNom = String(rawLabNom).trim().toLowerCase();
    }
  }

  private resoudreLaboratoirePersonnel() {
    this.filtreLaboActif = false;

    if (!this.estPersonnelLaboratoire) {
      return of(true);
    }

    if (this.laboratoireConnecteId !== '' || this.laboratoireConnecteNom !== '') {
      this.filtreLaboActif = true;
      return of(true);
    }

    const userId =
      this.utilisateurConnecte?.id != null ? String(this.utilisateurConnecte.id).trim() : '';
    const userEmail = String(this.utilisateurConnecte?.email ?? '').trim().toLowerCase();

    return this.http.get<any>(this.apiPersonnelLabo, { withCredentials: true }).pipe(
      map((rep: any) => {
        const liste = Array.isArray(rep)
          ? rep
          : Array.isArray(rep?.content)
            ? rep.content
            : Array.isArray(rep?.data)
              ? rep.data
              : [];

        const personnel = liste.find((p: any) => {
          const pUserId = p?.utilisateur?.id ?? p?.user?.id ?? p?.userId ?? p?.utilisateurId;
          const pId = p?.id;
          const pEmail = String(
            p?.utilisateur?.email ?? p?.user?.email ?? p?.email ?? ''
          )
            .trim()
            .toLowerCase();

          return (
            (userId !== '' &&
              ((pUserId != null && String(pUserId).trim() === userId) ||
                (pId != null && String(pId).trim() === userId))) ||
            (userEmail !== '' && pEmail === userEmail)
          );
        });

        if (personnel) {
          this.extraireInfosLaboDepuisObjet(personnel);
        }

        this.filtreLaboActif =
          this.laboratoireConnecteId !== '' || this.laboratoireConnecteNom !== '';

        return true;
      }),
      catchError(err => {
        console.warn('Impossible de résoudre le laboratoire via /personnel-laboratoire :', err);
        this.filtreLaboActif = false;
        return of(true);
      })
    );
  }

  private demandeCompatibleAvecLabConnecte(demande: DemandeOption): boolean {
    if (!this.estPersonnelLaboratoire || !this.filtreLaboActif) {
      return true;
    }

    const labObj = demande?.laboratoire ?? demande?.['labo'] ?? null;
    const labIdDemande =
      labObj?.id ?? demande?.['laboratoireId'] ?? demande?.['laboId'] ?? null;
    const labNomDemande = String(
      labObj?.nom ?? labObj?.libelle ?? demande?.['laboratoireNom'] ?? demande?.['laboNom'] ?? ''
    )
      .trim()
      .toLowerCase();

    if (this.laboratoireConnecteId !== '' && labIdDemande != null) {
      if (String(labIdDemande).trim() === this.laboratoireConnecteId) {
        return true;
      }
    }

    if (this.laboratoireConnecteNom !== '' && labNomDemande !== '') {
      if (
        labNomDemande === this.laboratoireConnecteNom ||
        labNomDemande.includes(this.laboratoireConnecteNom) ||
        this.laboratoireConnecteNom.includes(labNomDemande)
      ) {
        return true;
      }
    }

    return false;
  }

  private messageErreur(err: any): string {
    if (!err) return 'Une erreur inattendue est survenue.';
    if (typeof err?.error === 'string' && err.error.trim()) return err.error;
    if (err?.error?.message) return err.error.message;
    if (err?.error?.error) return err.error.error;
    if (err?.message) return err.message;
    if (err?.status) return `Erreur serveur (code ${err.status}).`;
    return 'Impossible de communiquer avec le serveur.';
  }

  private nouveauFormulaire() {
    return {
      id: '' as IdType,
      demandeId: '' as IdType,
      typeTestId: '' as IdType,
      dateResultat: this.dateLocaleMaintenant(),
      valeur: '',
      unite: '',
      valeurReferenceMin: '',
      valeurReferenceMax: '',
      interpretation: '',
      commentaire: ''
    };
  }

  private dateLocaleMaintenant(): string {
    const maintenant = new Date();
    const decalage = maintenant.getTimezoneOffset();
    return new Date(maintenant.getTime() - decalage * 60000).toISOString().slice(0, 16);
  }

  private reinitialiserInputPdf(): void {
    this.fichierPdfFormulaire = null;
    const input = window.document.getElementById(
      'fichierPdfFormulaire'
    ) as HTMLInputElement | null;
    if (input) {
      input.value = '';
    }
  }

  chargerResultats(forcer = false): void {
    if (this.chargement && !forcer) return;

    this.chargement = true;
    this.erreur = '';

    this.service.getTousLesResultats()
      .pipe(finalize(() => (this.chargement = false)))
      .subscribe({
        next: (data: ResultatAnalyse[]) => {
          this.resultats = Array.isArray(data)
            ? data.filter(r => r != null && r.id != null)
            : [];
        },
        error: (err: any) => {
          console.error('Erreur chargement résultats :', err);
          this.resultats = [];
          this.erreur = this.messageErreur(err);
        }
      });
  }

  chargerDemandes(): void {
    this.chargementDemandes = true;

    this.resoudreLaboratoirePersonnel()
      .pipe(
        switchMap(() => this.http.get<any>(this.apiDemandes, { withCredentials: true })),
        finalize(() => (this.chargementDemandes = false))
      )
      .subscribe({
        next: (data: any) => {
          const liste = Array.isArray(data)
            ? data
            : Array.isArray(data?.content)
              ? data.content
              : Array.isArray(data?.data)
                ? data.data
                : Array.isArray(data?.demandes)
                  ? data.demandes
                  : [];

          const toutesDemandes: DemandeOption[] = liste.filter((d: any) => d?.id != null);

          if (this.estPersonnelLaboratoire && this.filtreLaboActif) {
            const filtrees = toutesDemandes.filter(d =>
              this.demandeCompatibleAvecLabConnecte(d)
            );
            this.demandes = filtrees.length > 0 ? filtrees : toutesDemandes;
          } else {
            this.demandes = toutesDemandes;
          }
        },
        error: (err: any) => {
          console.error('Erreur chargement demandes :', err);
          this.demandes = [];
          this.erreur = this.messageErreur(err);
        }
      });
  }

  onDemandeChange(demandeId: IdType): void {
    this.formulaire.demandeId = demandeId ?? '';
    this.formulaire.typeTestId = '';
    this.typesTests = [];
    this.erreurTypesTests = '';

    this.documentsPdfDemande = [];
    this.erreurPdfFormulaire = '';
    this.messagePdfFormulaire = '';
    this.reinitialiserInputPdf();

    if (!demandeId) return;

    this.chargerTestsDemande(demandeId);
    this.chargerDocumentsDemande(demandeId);
  }

  private chargerTestsDemande(demandeId: IdType, typeTestAConserver: IdType = ''): void {
    if (!demandeId) {
      this.typesTests = [];
      this.formulaire.typeTestId = '';
      return;
    }

    this.chargementTypesTests = true;
    this.erreurTypesTests = '';
    this.typesTests = [];

    this.http.get<DemandeOption>(
      `${this.apiDemandes}/${encodeURIComponent(String(demandeId))}`,
      { withCredentials: true }
    )
      .pipe(finalize(() => (this.chargementTypesTests = false)))
      .subscribe({
        next: (demande: DemandeOption) => {
          const testsBruts = demande?.tests ?? demande?.typesTests ?? demande?.typeTests ?? [];
          const tests = Array.isArray(testsBruts) ? testsBruts : [];
          const testsUniques = new Map<string, TypeTestOption>();

          tests.forEach((element: any) => {
            const test = element?.typeTest ?? element;
            if (test?.id != null) {
              testsUniques.set(String(test.id), test);
            }
          });

          this.typesTests = Array.from(testsUniques.values());

          if (typeTestAConserver !== '') {
            const existe = this.typesTests.some(t => String(t.id) === String(typeTestAConserver));
            this.formulaire.typeTestId = existe ? typeTestAConserver : '';
            if (!existe) {
              this.erreurTypesTests =
                'Le type de test enregistré ne figure pas dans les tests associés à cette demande.';
            }
          } else {
            this.formulaire.typeTestId = '';
          }

          if (this.typesTests.length === 0) {
            this.erreurTypesTests = 'Aucun type de test associé à cette demande.';
          }
        },
        error: (err: any) => {
          console.error('Erreur chargement tests :', err);
          this.typesTests = [];
          this.formulaire.typeTestId = '';
          this.erreurTypesTests = this.messageErreur(err);
        }
      });
  }

  chargerDocumentsDemande(demandeId: IdType): void {
    if (!demandeId) {
      this.documentsPdfDemande = [];
      return;
    }

    this.chargementDocumentsPdf = true;
    this.erreurPdfFormulaire = '';

    this.service.obtenirDocumentsPdf(demandeId)
      .pipe(finalize(() => (this.chargementDocumentsPdf = false)))
      .subscribe({
        next: (docs: DocumentResultat[]) => {
          if (String(this.formulaire.demandeId) === String(demandeId)) {
            this.documentsPdfDemande = Array.isArray(docs) ? docs : [];
          }
        },
        error: (err: any) => {
          if (String(this.formulaire.demandeId) === String(demandeId)) {
            this.documentsPdfDemande = [];
          }
          if (err?.status !== 404) {
            this.erreurPdfFormulaire = this.messageErreur(err);
          }
        }
      });
  }

  onFichierPdfFormulaireChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const fichier = input.files && input.files.length > 0 ? input.files[0] : null;

    this.erreurPdfFormulaire = '';
    this.messagePdfFormulaire = '';
    this.fichierPdfFormulaire = null;

    if (!fichier) return;

    const estPdf =
      fichier.type === 'application/pdf' || fichier.name.toLowerCase().endsWith('.pdf');
    if (!estPdf) {
      input.value = '';
      this.erreurPdfFormulaire = 'Veuillez sélectionner un fichier PDF valide.';
      return;
    }

    if (fichier.size === 0) {
      input.value = '';
      this.erreurPdfFormulaire = 'Le fichier sélectionné est vide.';
      return;
    }

    const tailleMax = 15 * 1024 * 1024;
    if (fichier.size > tailleMax) {
      input.value = '';
      this.erreurPdfFormulaire = 'Le fichier dépasse la taille maximale autorisée de 15 Mo.';
      return;
    }

    this.fichierPdfFormulaire = fichier;
  }

  associerPdfALaDemande(): void {
    this.erreurPdfFormulaire = '';
    this.messagePdfFormulaire = '';

    if (!this.estPersonnelLaboratoire) {
      this.erreurPdfFormulaire = 'Seul le personnel du laboratoire peut associer un PDF.';
      return;
    }

    const demandeId = this.formulaire.demandeId;
    if (!demandeId) {
      this.erreurPdfFormulaire = 'Veuillez d’abord sélectionner une demande dans le formulaire.';
      return;
    }

    if (!this.fichierPdfFormulaire) {
      this.erreurPdfFormulaire = 'Veuillez choisir un fichier PDF à associer.';
      return;
    }

    this.importPdfEnCours = true;

    this.service.importerPdf(demandeId, this.fichierPdfFormulaire)
      .pipe(finalize(() => (this.importPdfEnCours = false)))
      .subscribe({
        next: () => {
          this.reinitialiserInputPdf();
          this.messagePdfFormulaire = 'PDF associé à la demande avec succès.';
          this.chargerDocumentsDemande(demandeId);
        },
        error: (err: any) => {
          this.erreurPdfFormulaire = this.messageErreur(err);
        }
      });
  }

  consulterDocumentPdf(doc: DocumentResultat): void {
    this.erreurPdfFormulaire = '';
    this.service.consulterPdf(doc.id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(() => window.URL.revokeObjectURL(url), 60000);
      },
      error: (err: any) => {
        this.erreurPdfFormulaire = this.messageErreur(err);
      }
    });
  }

  telechargerDocumentPdf(doc: DocumentResultat): void {
    this.erreurPdfFormulaire = '';
    this.service.telechargerPdf(doc.id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const lien = document.createElement('a');
        lien.href = url;
        lien.download = doc.nomFichierOriginal || doc.nomFichier || `resultat-${doc.id}.pdf`;
        lien.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err: any) => {
        this.erreurPdfFormulaire = this.messageErreur(err);
      }
    });
  }

  supprimerDocumentPdf(doc: DocumentResultat): void {
    if (!this.formulaire.demandeId) return;
    if (!window.confirm(`Supprimer le document "${doc.nomFichierOriginal || doc.id}" ?`)) {
      return;
    }

    this.erreurPdfFormulaire = '';
    this.messagePdfFormulaire = '';

    this.service.supprimerPdf(doc.id).subscribe({
      next: () => {
        this.messagePdfFormulaire = 'Document PDF supprimé.';
        this.chargerDocumentsDemande(this.formulaire.demandeId);
      },
      error: (err: any) => {
        this.erreurPdfFormulaire = this.messageErreur(err);
      }
    });
  }

  libelleDemande(demande: DemandeOption): string {
    const reference = demande.reference ? ` — ${demande.reference}` : '';
    const laboratoire = demande.laboratoire?.nom ? ` | ${demande.laboratoire.nom}` : '';
    return `${demande.id}${reference}${laboratoire}`;
  }

  libelleTypeTest(test: TypeTestOption): string {
    return test.nom || test.libelle || test.code || String(test.id);
  }

  libelleRapport(rapport: RapportReference | string | null | undefined): string {
    if (!rapport) {
      return '—';
    }
    return typeof rapport === 'string' ? rapport : String(rapport.id ?? '—');
  }

  ouvrirCreation(): void {
    this.erreur = '';
    this.message = '';
    this.erreurTypesTests = '';
    this.erreurPdfFormulaire = '';
    this.messagePdfFormulaire = '';
    this.rechercheDemande = '';
    this.modeModification = false;
    this.formulaire = this.nouveauFormulaire();
    this.typesTests = [];
    this.documentsPdfDemande = [];
    this.reinitialiserInputPdf();
    this.formulaireVisible = true;
  }

  fermerFormulaire(): void {
    if (this.enregistrementEnCours || this.importPdfEnCours) return;
    this.formulaireVisible = false;
    this.erreur = '';
    this.erreurTypesTests = '';
    this.erreurPdfFormulaire = '';
    this.rechercheDemande = '';
    this.reinitialiserInputPdf();
  }

  ouvrirModification(resultat: ResultatAnalyse): void {
    this.erreur = '';
    this.message = '';
    this.erreurTypesTests = '';
    this.erreurPdfFormulaire = '';
    this.messagePdfFormulaire = '';
    this.rechercheDemande = '';
    this.modeModification = true;
    this.reinitialiserInputPdf();

    const demandeId = resultat.demande?.id ?? '';
    const typeTestId = resultat.typeTest?.id ?? '';

    this.formulaire = {
      id: resultat.id ?? '',
      demandeId,
      typeTestId,
      dateResultat: resultat.dateResultat
        ? resultat.dateResultat.slice(0, 16)
        : this.dateLocaleMaintenant(),
      valeur: resultat.valeur == null ? '' : String(resultat.valeur),
      unite: resultat.unite ?? '',
      valeurReferenceMin:
        resultat.valeurReferenceMin == null ? '' : String(resultat.valeurReferenceMin),
      valeurReferenceMax:
        resultat.valeurReferenceMax == null ? '' : String(resultat.valeurReferenceMax),
      interpretation: resultat.interpretation ?? '',
      commentaire: resultat.commentaire ?? ''
    };

    this.formulaireVisible = true;

    if (demandeId !== '') {
      this.chargerTestsDemande(demandeId, typeTestId);
      this.chargerDocumentsDemande(demandeId);
    } else {
      this.typesTests = [];
      this.documentsPdfDemande = [];
      this.erreurTypesTests = 'La demande associée à ce résultat est introuvable.';
    }
  }

  enregistrer(): void {
    if (this.enregistrementEnCours) return;

    this.erreur = '';
    this.message = '';

    const id = this.formulaire.id;
    const demandeId = this.formulaire.demandeId;
    const typeTestId = this.formulaire.typeTestId;

    if (this.modeModification && (id === '' || id == null)) {
      this.erreur = 'L’identifiant du résultat à modifier est introuvable.';
      return;
    }

    if (demandeId === '' || typeTestId === '') {
      this.erreur = 'Veuillez sélectionner une demande et un type de test.';
      return;
    }

    if (!this.formulaire.dateResultat) {
      this.erreur = 'Veuillez renseigner la date du résultat.';
      return;
    }

    if (this.chargementTypesTests) {
      this.erreur = 'Veuillez attendre le chargement des types de tests.';
      return;
    }

    const typeTestExiste = this.typesTests.some(t => String(t.id) === String(typeTestId));
    if (!typeTestExiste) {
      this.erreur =
        'Le type de test sélectionné ne correspond pas aux tests associés à cette demande.';
      return;
    }

    const minTexte = String(this.formulaire.valeurReferenceMin ?? '').trim();
    const maxTexte = String(this.formulaire.valeurReferenceMax ?? '').trim();
    const min = minTexte === '' ? null : Number(minTexte);
    const max = maxTexte === '' ? null : Number(maxTexte);

    if ((min !== null && !Number.isFinite(min)) || (max !== null && !Number.isFinite(max))) {
      this.erreur = 'Les valeurs de référence doivent être numériques.';
      return;
    }

    if (min !== null && max !== null && min > max) {
      this.erreur = 'La référence minimale ne peut pas dépasser la référence maximale.';
      return;
    }

    const valeur = String(this.formulaire.valeur ?? '').trim();

    const payload: ResultatAnalysePayload = {
      demande: { id: demandeId },
      typeTest: { id: typeTestId },
      dateResultat: this.formulaire.dateResultat,
      valeur: valeur === '' ? null : valeur,
      unite: this.formulaire.unite.trim(),
      valeurReferenceMin: min,
      valeurReferenceMax: max,
      interpretation: this.formulaire.interpretation.trim(),
      commentaire: this.formulaire.commentaire.trim()
    };

    const estModification = this.modeModification;
    const fichierAJoindre = this.fichierPdfFormulaire;

    this.enregistrementEnCours = true;

    const requete = estModification
      ? this.service.modifierResultat(id, payload as Partial<ResultatAnalyse>)
      : this.service.creerResultat(payload);

    requete
      .pipe(finalize(() => (this.enregistrementEnCours = false)))
      .subscribe({
        next: (resultatEnregistre: ResultatAnalyse) => {
          this.formulaireVisible = false;
          this.message = estModification
            ? 'Résultat modifié avec succès.'
            : `Résultat ${resultatEnregistre?.id ?? ''} créé avec succès.`;

          if (fichierAJoindre && this.estPersonnelLaboratoire) {
            this.service.importerPdf(demandeId, fichierAJoindre).subscribe({
              next: () => {
                this.reinitialiserInputPdf();
                this.message += ' PDF associé à la demande.';
                this.chargerResultats(true);
              },
              error: (err: any) => {
                this.reinitialiserInputPdf();
                this.erreur = `Résultat enregistré, mais échec de l’association du PDF : ${this.messageErreur(err)}`;
                this.chargerResultats(true);
              }
            });
          } else {
            this.chargerResultats(true);
          }
        },
        error: (err: any) => {
          console.error('Erreur enregistrement résultat :', err);
          this.erreur = this.messageErreur(err);
        }
      });
  }

  associerRapport(resultat: ResultatAnalyse): void {
    this.erreur = '';
    this.message = '';

    const rapportActuel: any = resultat.rapport;
    const rapportIdActuel =
      typeof rapportActuel === 'string' ? rapportActuel : rapportActuel?.id ?? '';

    const rapportId = window.prompt(
      'Saisissez l’identifiant du rapport à associer :',
      String(rapportIdActuel)
    );

    if (rapportId === null) return;

    const id = rapportId.trim();
    if (!id) {
      this.erreur = 'L’identifiant du rapport est obligatoire.';
      return;
    }

    this.service.associerAuRapport(resultat.id, id).subscribe({
      next: () => {
        this.message = 'Rapport associé avec succès.';
        this.chargerResultats(true);
      },
      error: (err: any) => {
        this.erreur = this.messageErreur(err);
      }
    });
  }

  supprimer(resultat: ResultatAnalyse): void {
    this.erreur = '';
    this.message = '';

    if (!window.confirm(`Voulez-vous vraiment supprimer le résultat "${resultat.id}" ?`)) {
      return;
    }

    this.service.supprimerResultat(resultat.id).subscribe({
      next: () => {
        this.message = 'Résultat supprimé avec succès.';
        this.chargerResultats(true);
      },
      error: (err: any) => {
        this.erreur = this.messageErreur(err);
      }
    });
  }
}