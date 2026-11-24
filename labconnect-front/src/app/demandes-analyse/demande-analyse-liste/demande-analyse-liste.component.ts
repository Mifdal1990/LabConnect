import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  Component,
  OnInit,
  PLATFORM_ID,
  Inject
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  DemandeAnalyse,
  DemandeAnalyseCreation,
  DemandeAnalyseService,
  Patient,
  Medecin,
  Laboratoire,
  TypeTest,
  StatutDemande,
  CabinetMedicalRef
} from '../demande-analyse.service';

interface UtilisateurConnecte {
  id: string;
  role: string;
  nom?: string;
  prenom?: string;
  email?: string;
  medecinId?: string;
  cabinetMedical?: CabinetMedicalRef | null;
  cabinetMedicalId?: string;
  cabinetId?: string;
}

@Component({
  selector: 'app-demande-analyse-liste',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './demande-analyse-liste.component.html',
  styleUrls: ['./demande-analyse-liste.component.css']
})
export class DemandeAnalyseListeComponent implements OnInit {

  demandes: DemandeAnalyse[] = [];
  patients: Patient[] = [];
  medecins: Medecin[] = [];
  laboratoires: Laboratoire[] = [];
  typesTests: TypeTest[] = [];

  chargement = false;
  chargementLaboratoires = false;
  chargementTests = false;
  enregistrement = false;
  afficherFormulaire = false;

  recherche = '';
  messageErreur = '';
  messageSucces = '';
  erreurLaboratoires = '';
  erreurTests = '';

  // Recherche des patients et laboratoires
  patientRecherche = '';
  laboratoireRecherche = '';

  afficherSuggestionsPatients = false;
  afficherSuggestionsLaboratoires = false;

  utilisateurConnecte: UtilisateurConnecte | null = null;
  roleUtilisateur = '';
  medecinConnecteId = '';
  private cabinetMedecinId = '';
  private cabinetMedecinNom = '';

  private requeteTestsLaboratoire = 0;

  statuts: StatutDemande[] = [
    'EN_ATTENTE',
    'ECHANTILLON_COLLECTE',
    'PRIS_EN_CHARGE',
    'EN_COURS_DE_TRAITEMENT',
    'TERMINE',
    'ANNULE'
  ];

  nouvelleDemande = this.formulaireVide();

  constructor(
    private demandeService: DemandeAnalyseService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.chargerUtilisateurConnecte();
    this.chargerDonnees();
  }

  // ============================================================
  // UTILISATEUR CONNECTÉ & CABINET MÉDICAL
  // ============================================================

  private extraireCabinetDepuisObjet(source: any): { id: string; nom: string } {
    if (!source) {
      return { id: '', nom: '' };
    }

    const cab =
      source?.cabinetMedical ??
      source?.cabinet ??
      source?.medecin?.cabinetMedical ??
      source?.medecin?.cabinet ??
      null;

    const rawId =
      cab?.id ??
      (typeof cab === 'string' ? cab : '') ??
      source?.cabinetMedicalId ??
      source?.cabinetId ??
      source?.idCabinet ??
      source?.medecin?.cabinetMedicalId ??
      '';

    const rawNom =
      cab?.nom ??
      cab?.libelle ??
      source?.cabinetMedicalNom ??
      source?.cabinetNom ??
      source?.nomCabinet ??
      '';

    return {
      id: rawId !== '' && rawId != null ? String(rawId).trim() : '',
      nom: rawNom !== '' && rawNom != null ? String(rawNom).trim().toLowerCase() : ''
    };
  }

  chargerUtilisateurConnecte(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {
      const utilisateurJson =
        sessionStorage.getItem('labconnect_user') ??
        localStorage.getItem('labconnect_user');

      if (!utilisateurJson) {
        this.utilisateurConnecte = null;
        this.roleUtilisateur = '';
        this.medecinConnecteId = '';
        this.cabinetMedecinId = '';
        this.cabinetMedecinNom = '';
        return;
      }

      const utilisateur = JSON.parse(utilisateurJson);

      this.utilisateurConnecte = utilisateur as UtilisateurConnecte;

      this.roleUtilisateur = (utilisateur.role || '')
        .toString()
        .trim()
        .toUpperCase()
        .replace(/^ROLE_/, '');

      this.medecinConnecteId =
        this.roleUtilisateur === 'MEDECIN'
          ? (utilisateur.medecinId || utilisateur.id || '').toString().trim()
          : '';

      const cab = this.extraireCabinetDepuisObjet(utilisateur);
      this.cabinetMedecinId = cab.id;
      this.cabinetMedecinNom = cab.nom;

    } catch (erreur) {
      console.error('Erreur de récupération de l’utilisateur connecté :', erreur);

      this.utilisateurConnecte = null;
      this.roleUtilisateur = '';
      this.medecinConnecteId = '';
      this.cabinetMedecinId = '';
      this.cabinetMedecinNom = '';
    }
  }

  private synchroniserProfilMedecin(): void {
    if (!this.estMedecin || this.medecins.length === 0) {
      return;
    }

    const userId = String(this.utilisateurConnecte?.id ?? '').trim();
    const userEmail = String(this.utilisateurConnecte?.email ?? '')
      .trim()
      .toLowerCase();

    const profil = this.medecins.find((m: any) => {
      const mUserId = m?.utilisateur?.id ?? m?.userId ?? m?.utilisateurId;
      const mEmail = String(m?.utilisateur?.email ?? m?.email ?? '')
        .trim()
        .toLowerCase();

      return (
        (this.medecinConnecteId && String(m.id).trim() === this.medecinConnecteId) ||
        (userId && mUserId != null && String(mUserId).trim() === userId) ||
        (userId && String(m.id).trim() === userId) ||
        (userEmail && mEmail === userEmail)
      );
    });

    if (profil) {
      if (profil.id) {
        this.medecinConnecteId = String(profil.id).trim();
        this.nouvelleDemande.medecinId = this.medecinConnecteId;
      }
      const cab = this.extraireCabinetDepuisObjet(profil);
      if (cab.id) this.cabinetMedecinId = cab.id;
      if (cab.nom) this.cabinetMedecinNom = cab.nom;
    }
  }

  private extraireCabinetsPatient(patient: Patient): CabinetMedicalRef[] {
    const liste: CabinetMedicalRef[] = [];

    if (Array.isArray(patient?.cabinetsMedicaux)) {
      for (const c of patient.cabinetsMedicaux) {
        if (c && (c.id || c.nom)) {
          liste.push({ id: String(c.id ?? ''), nom: c.nom });
        }
      }
    }

    const cabPrincipal: any =
      patient?.cabinetMedical ?? (patient as any)?.cabinet ?? null;
    if (cabPrincipal) {
      const id = String(
        cabPrincipal.id ?? (typeof cabPrincipal === 'string' ? cabPrincipal : '')
      );
      const nom =
        typeof cabPrincipal === 'object'
          ? (cabPrincipal.nom ?? cabPrincipal.libelle)
          : undefined;
      if (id || nom) {
        liste.push({ id, nom });
      }
    }

    const cabIdPlat = String(
      (patient as any)?.cabinetMedicalId ?? (patient as any)?.cabinetId ?? ''
    ).trim();
    if (cabIdPlat) {
      liste.push({ id: cabIdPlat });
    }

    return liste;
  }

  private patientAppartientAuCabinetMedecin(patient: Patient): boolean {
    if (!this.estMedecin) {
      return true;
    }

    if (!this.cabinetMedecinId && !this.cabinetMedecinNom) {
      return true;
    }

    const cabs = this.extraireCabinetsPatient(patient);
    return cabs.some(c => {
      const cId = String(c.id ?? '').trim();
      const cNom = String(c.nom ?? '').trim().toLowerCase();

      if (this.cabinetMedecinId && cId === this.cabinetMedecinId) {
        return true;
      }

      if (this.cabinetMedecinNom && cNom) {
        if (
          cNom === this.cabinetMedecinNom ||
          cNom.includes(this.cabinetMedecinNom) ||
          this.cabinetMedecinNom.includes(cNom)
        ) {
          return true;
        }
      }

      return false;
    });
  }

  get patientsDuCabinetMedecin(): Patient[] {
    if (!this.estMedecin) {
      return this.patients;
    }
    return this.patients.filter(p => this.patientAppartientAuCabinetMedecin(p));
  }

  get estMedecin(): boolean {
    return this.roleUtilisateur === 'MEDECIN';
  }

  get nomMedecinConnecte(): string {
    if (!this.estMedecin) {
      return '';
    }

    const medecin = this.medecins.find(
      element => element.id === this.medecinConnecteId
    );

    if (medecin) {
      return `Dr ${medecin.prenom || ''} ${medecin.nom || ''}`.trim();
    }

    const prenom = this.utilisateurConnecte?.prenom || '';
    const nom = this.utilisateurConnecte?.nom || '';
    const nomComplet = `${prenom} ${nom}`.trim();

    if (nomComplet) {
      return `Dr ${nomComplet}`;
    }

    return `Médecin connecté (${this.medecinConnecteId})`;
  }

  // ============================================================
  // FORMULAIRE
  // ============================================================

  formulaireVide(): {
    patientId: string;
    medecinId: string;
    laboratoireId: string;
    testIds: string[];
    remarques: string;
  } {
    return {
      patientId: '',
      medecinId: '',
      laboratoireId: '',
      testIds: [],
      remarques: ''
    };
  }

  // ============================================================
  // STATISTIQUES
  // ============================================================

  get nombreEnAttente(): number {
    return this.demandes.filter(
      demande => demande.statut === 'EN_ATTENTE'
    ).length;
  }

  get nombreEnCours(): number {
    return this.demandes.filter(
      demande => demande.statut === 'EN_COURS_DE_TRAITEMENT'
    ).length;
  }

  get nombreTerminees(): number {
    return this.demandes.filter(
      demande => demande.statut === 'TERMINE'
    ).length;
  }

  // ============================================================
  // RECHERCHE DES DEMANDES
  // ============================================================

  get demandesFiltrees(): DemandeAnalyse[] {
    const terme = this.normaliserRecherche(this.recherche);

    if (!terme) {
      return this.demandes;
    }

    return this.demandes.filter(demande =>
      this.normaliserRecherche(demande.reference).includes(terme) ||
      this.normaliserRecherche(demande.id).includes(terme) ||
      this.normaliserRecherche(demande.patient?.nom).includes(terme) ||
      this.normaliserRecherche(demande.patient?.prenom).includes(terme) ||
      this.normaliserRecherche(demande.medecin?.nom).includes(terme) ||
      this.normaliserRecherche(demande.laboratoire?.nom).includes(terme) ||
      this.normaliserRecherche(demande.statut).includes(terme)
    );
  }

  // ============================================================
  // OUTILS DE RECHERCHE
  // ============================================================

  private normaliserRecherche(valeur: any): string {
    return String(valeur ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  obtenirCin(patient: Patient): string {
    const p = patient as any;
    return p.cin || p.numeroCIN || '';
  }

  // ============================================================
  // RECHERCHE INTELLIGENTE DES PATIENTS (MÊME CABINET QUE LE MÉDECIN)
  // ============================================================

  get patientsFiltrees(): Patient[] {
    const sourcePatients = this.patientsDuCabinetMedecin;
    const terme = this.normaliserRecherche(this.patientRecherche);

    if (!terme) {
      return sourcePatients.slice(0, 30);
    }

    return sourcePatients.filter(patient => {
      const p = patient as any;

      const informations = [
        p.id,
        p.nom,
        p.prenom,
        p.cin,
        p.numeroCIN,
        p.telephone,
        p.email
      ];

      return informations.some(valeur =>
        this.normaliserRecherche(valeur).includes(terme)
      );
    }).slice(0, 30);
  }

  get patientSelectionne(): Patient | undefined {
    return this.patientsDuCabinetMedecin.find(
      patient => patient.id === this.nouvelleDemande.patientId
    );
  }

  filtrerPatients(): void {
    this.afficherSuggestionsPatients = true;

    const patient = this.patientSelectionne;

    if (
      patient &&
      this.patientRecherche !==
      `${patient.prenom || ''} ${patient.nom || ''}`.trim()
    ) {
      this.nouvelleDemande.patientId = '';
    }
  }

  selectionnerPatient(patient: Patient): void {
    this.nouvelleDemande.patientId = patient.id;

    this.patientRecherche =
      `${patient.prenom || ''} ${patient.nom || ''}`.trim();

    this.afficherSuggestionsPatients = false;
  }

  effacerRecherchePatient(): void {
    this.patientRecherche = '';
    this.nouvelleDemande.patientId = '';
    this.afficherSuggestionsPatients = true;
  }

  // ============================================================
  // RECHERCHE INTELLIGENTE DES LABORATOIRES
  // ============================================================

  get laboratoiresFiltres(): Laboratoire[] {
    const terme = this.normaliserRecherche(this.laboratoireRecherche);

    if (!terme) {
      return this.laboratoires.slice(0, 30);
    }

    return this.laboratoires.filter(laboratoire => {
      const l = laboratoire as any;

      const informations = [
        l.id,
        l.nom,
        l.ville,
        l.adresse
      ];

      return informations.some(valeur =>
        this.normaliserRecherche(valeur).includes(terme)
      );
    }).slice(0, 30);
  }

  get laboratoireSelectionne(): Laboratoire | undefined {
    return this.laboratoires.find(
      laboratoire => laboratoire.id === this.nouvelleDemande.laboratoireId
    );
  }

  filtrerLaboratoires(): void {
    this.afficherSuggestionsLaboratoires = true;

    const laboratoire = this.laboratoireSelectionne;

    if (
      laboratoire &&
      this.laboratoireRecherche !== laboratoire.nom
    ) {
      this.nouvelleDemande.laboratoireId = '';
      this.changerLaboratoire();
    }
  }

  selectionnerLaboratoire(laboratoire: Laboratoire): void {
    this.nouvelleDemande.laboratoireId = laboratoire.id;
    this.laboratoireRecherche = laboratoire.nom;

    this.afficherSuggestionsLaboratoires = false;

    this.changerLaboratoire();
  }

  effacerRechercheLaboratoire(): void {
    this.laboratoireRecherche = '';
    this.nouvelleDemande.laboratoireId = '';
    this.afficherSuggestionsLaboratoires = true;

    this.changerLaboratoire();
  }

  // ============================================================
  // CHARGEMENT DES DONNÉES
  // ============================================================

  chargerDonnees(): void {
    this.chargement = true;
    this.messageErreur = '';

    this.demandeService.getToutesLesDemandes().subscribe({
      next: donnees => {
        this.demandes = donnees || [];
        this.chargement = false;
      },
      error: erreur => {
        console.error('Erreur de chargement des demandes :', erreur);

        this.messageErreur =
          'Impossible de charger les demandes. Vérifiez le backend Spring Boot.';

        this.chargement = false;
      }
    });

    this.demandeService.getPatients().subscribe({
      next: donnees => {
        this.patients = donnees || [];
      },
      error: erreur => {
        console.error('Erreur de chargement des patients :', erreur);
        this.patients = [];
      }
    });

    this.demandeService.getMedecins().subscribe({
      next: donnees => {
        this.medecins = donnees || [];
        this.synchroniserProfilMedecin();

        if (this.estMedecin && this.medecinConnecteId) {
          this.nouvelleDemande.medecinId = this.medecinConnecteId;
        }
      },
      error: erreur => {
        console.error('Erreur de chargement des médecins :', erreur);
        this.medecins = [];
      }
    });

    this.chargerLaboratoires();
  }

  chargerLaboratoires(): void {
    this.chargementLaboratoires = true;
    this.erreurLaboratoires = '';

    this.demandeService.getLaboratoiresActifs().subscribe({
      next: donnees => {
        this.laboratoires = donnees || [];
        this.chargementLaboratoires = false;

        if (this.laboratoires.length === 0) {
          this.erreurLaboratoires =
            'Aucun laboratoire actif n’est disponible.';
        }
      },
      error: erreur => {
        console.error('Erreur de chargement des laboratoires :', erreur);

        this.laboratoires = [];
        this.chargementLaboratoires = false;
        this.erreurLaboratoires =
          'Impossible de charger les laboratoires. Vérifiez le backend.';
      }
    });
  }

  // ============================================================
  // SÉLECTION DU LABORATOIRE ET CHARGEMENT DES TESTS
  // ============================================================

  changerLaboratoire(): void {
    const laboratoireId = this.nouvelleDemande.laboratoireId;
    const numeroRequete = ++this.requeteTestsLaboratoire;

    this.typesTests = [];
    this.nouvelleDemande.testIds = [];
    this.erreurTests = '';

    if (!laboratoireId) {
      this.chargementTests = false;
      return;
    }

    this.chargementTests = true;

    this.demandeService
      .getTypesTestsParLaboratoire(laboratoireId)
      .subscribe({
        next: donnees => {
          if (
            numeroRequete !== this.requeteTestsLaboratoire ||
            laboratoireId !== this.nouvelleDemande.laboratoireId
          ) {
            return;
          }

          this.typesTests = donnees || [];
          this.chargementTests = false;

          if (this.typesTests.length === 0) {
            this.erreurTests =
              'Aucun type de test n’est associé à ce laboratoire.';
          }
        },
        error: erreur => {
          console.error('Erreur de chargement des tests du laboratoire :', erreur);

          if (numeroRequete !== this.requeteTestsLaboratoire) {
            return;
          }

          this.typesTests = [];
          this.nouvelleDemande.testIds = [];
          this.chargementTests = false;
          this.erreurTests =
            'Impossible de charger les tests de ce laboratoire.';
        }
      });
  }

  // ============================================================
  // OUVERTURE ET FERMETURE DU FORMULAIRE
  // ============================================================

  ouvrirFormulaire(): void {
    this.requeteTestsLaboratoire++;

    this.nouvelleDemande = this.formulaireVide();

    this.patientRecherche = '';
    this.laboratoireRecherche = '';

    this.afficherSuggestionsPatients = false;
    this.afficherSuggestionsLaboratoires = false;

    this.typesTests = [];
    this.chargementTests = false;
    this.erreurTests = '';

    this.synchroniserProfilMedecin();

    if (this.estMedecin) {
      this.nouvelleDemande.medecinId = this.medecinConnecteId;
    }

    this.messageErreur = '';
    this.messageSucces = '';
    this.afficherFormulaire = true;
  }

  fermerFormulaire(): void {
    if (this.enregistrement) {
      return;
    }

    this.requeteTestsLaboratoire++;

    this.afficherFormulaire = false;
    this.nouvelleDemande = this.formulaireVide();

    this.patientRecherche = '';
    this.laboratoireRecherche = '';

    this.afficherSuggestionsPatients = false;
    this.afficherSuggestionsLaboratoires = false;

    this.typesTests = [];
    this.chargementTests = false;
    this.erreurTests = '';
  }

  // ============================================================
  // SÉLECTION DES TESTS
  // ============================================================

  testSelectionne(testId: string): boolean {
    return this.nouvelleDemande.testIds.includes(testId);
  }

  changerSelectionTest(testId: string, evenement: Event): void {
    const input = evenement.target as HTMLInputElement;

    const testDisponible = this.typesTests.some(
      test => test.id === testId
    );

    if (!testDisponible) {
      input.checked = false;
      return;
    }

    if (input.checked) {
      if (!this.nouvelleDemande.testIds.includes(testId)) {
        this.nouvelleDemande.testIds.push(testId);
      }
    } else {
      this.nouvelleDemande.testIds =
        this.nouvelleDemande.testIds.filter(id => id !== testId);
    }
  }

  // ============================================================
  // CRÉATION D'UNE DEMANDE
  // ============================================================

  creerDemande(): void {
    this.messageErreur = '';
    this.messageSucces = '';

    this.synchroniserProfilMedecin();

    if (
      !this.nouvelleDemande.patientId ||
      !this.patientsDuCabinetMedecin.some(p => p.id === this.nouvelleDemande.patientId)
    ) {
      this.messageErreur =
        'Veuillez sélectionner un patient valide rattaché à votre cabinet médical.';
      return;
    }

    const medecinId = this.estMedecin
      ? this.medecinConnecteId
      : this.nouvelleDemande.medecinId;

    if (!medecinId) {
      this.messageErreur = this.estMedecin
        ? 'Impossible d’identifier le médecin connecté. Veuillez vous reconnecter.'
        : 'Veuillez sélectionner un médecin.';
      return;
    }

    if (
      !this.nouvelleDemande.laboratoireId ||
      !this.laboratoires.some(l => l.id === this.nouvelleDemande.laboratoireId)
    ) {
      this.messageErreur = 'Veuillez sélectionner un laboratoire valide.';
      return;
    }

    if (this.chargementTests) {
      this.messageErreur =
        'Veuillez attendre le chargement des types de tests du laboratoire.';
      return;
    }

    if (this.typesTests.length === 0) {
      this.messageErreur =
        'Aucun type de test disponible pour le laboratoire sélectionné.';
      return;
    }

    if (this.nouvelleDemande.testIds.length === 0) {
      this.messageErreur = 'Sélectionnez au moins un type de test.';
      return;
    }

    const testsDisponiblesIds = new Set(
      this.typesTests.map(test => test.id)
    );

    const selectionInvalide = this.nouvelleDemande.testIds.some(
      id => !testsDisponiblesIds.has(id)
    );

    if (selectionInvalide) {
      this.messageErreur =
        'La sélection contient un test qui ne correspond pas au laboratoire choisi.';
      return;
    }

    const demande: DemandeAnalyseCreation = {
      remarques: this.nouvelleDemande.remarques.trim(),
      patient: {
        id: this.nouvelleDemande.patientId
      },
      medecin: {
        id: medecinId
      },
      laboratoire: {
        id: this.nouvelleDemande.laboratoireId
      },
      tests: this.nouvelleDemande.testIds.map(id => ({ id }))
    };

    this.enregistrement = true;

    this.demandeService.creerDemande(demande).subscribe({
      next: demandeCreee => {
        this.enregistrement = false;
        this.afficherFormulaire = false;

        this.requeteTestsLaboratoire++;
        this.nouvelleDemande = this.formulaireVide();

        this.patientRecherche = '';
        this.laboratoireRecherche = '';

        this.afficherSuggestionsPatients = false;
        this.afficherSuggestionsLaboratoires = false;

        this.typesTests = [];
        this.chargementTests = false;
        this.erreurTests = '';

        this.messageSucces =
          `Demande créée avec succès : ${demandeCreee.id} — ${demandeCreee.reference}`;

        this.chargerDonnees();
      },

      error: erreur => {
        console.error('Erreur de création de la demande :', erreur);

        this.enregistrement = false;

        const detailBackend =
          typeof erreur?.error === 'string'
            ? erreur.error
            : erreur?.error?.message ||
              erreur?.error?.error ||
              '';

        this.messageErreur = detailBackend
          ? `Échec de création (HTTP ${erreur?.status || 400}) : ${detailBackend}`
          : 'Échec de création. Vérifiez les données et les logs Spring Boot.';
      }
    });
  }

  // ============================================================
  // SUPPRESSION
  // ============================================================

  supprimerDemande(demande: DemandeAnalyse): void {
    const confirmer = window.confirm(
      `Voulez-vous supprimer la demande ${demande.reference} ?`
    );

    if (!confirmer) {
      return;
    }

    this.messageErreur = '';
    this.messageSucces = '';

    this.demandeService.supprimerDemande(demande.id).subscribe({
      next: () => {
        this.demandes = this.demandes.filter(
          element => element.id !== demande.id
        );

        this.messageSucces = 'La demande a été supprimée.';
      },

      error: erreur => {
        console.error('Erreur de suppression :', erreur);

        this.messageErreur =
          'Impossible de supprimer cette demande. Vérifiez si elle est liée à d’autres données.';
      }
    });
  }

  // ============================================================
  // MODIFICATION DU STATUT
  // ============================================================

  modifierStatut(
    demande: DemandeAnalyse,
    evenement: Event
  ): void {
    const select = evenement.target as HTMLSelectElement;
    const nouveauStatut = select.value as StatutDemande;
    const ancienStatut = demande.statut;

    this.messageErreur = '';
    this.messageSucces = '';

    this.demandeService
      .changerStatut(demande.id, nouveauStatut)
      .subscribe({
        next: resultat => {
          demande.statut = resultat?.statut || nouveauStatut;
          this.messageSucces = 'Le statut a été mis à jour.';
        },

        error: erreur => {
          console.error('Erreur de modification du statut :', erreur);

          demande.statut = ancienStatut;
          select.value = ancienStatut;

          this.messageErreur =
            'Impossible de modifier le statut de cette demande.';
        }
      });
  }

  // ============================================================
  // LIBELLÉS DES STATUTS
  // ============================================================

  libelleStatut(statut: StatutDemande): string {
    const libelles: Record<StatutDemande, string> = {
      EN_ATTENTE: 'En attente',
      ECHANTILLON_COLLECTE: 'Échantillon collecté',
      PRIS_EN_CHARGE: 'Pris en charge',
      EN_COURS_DE_TRAITEMENT: 'En cours de traitement',
      TERMINE: 'Terminé',
      ANNULE: 'Annulé'
    };

    return libelles[statut] || statut;
  }

  classeStatut(statut: StatutDemande): string {
    const classes: Record<StatutDemande, string> = {
      EN_ATTENTE: 'attente',
      ECHANTILLON_COLLECTE: 'collecte',
      PRIS_EN_CHARGE: 'prise-charge',
      EN_COURS_DE_TRAITEMENT: 'en-cours',
      TERMINE: 'termine',
      ANNULE: 'annule'
    };

    return classes[statut] || '';
  }

  // ============================================================
  // TRACK BY
  // ============================================================

  trackById(
    index: number,
    element: { id: string }
  ): string {
    return element.id;
  }
}