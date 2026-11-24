import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, catchError, map, of, switchMap } from 'rxjs';

import {
  InfirmierService,
  Infirmier,
  NouveauInfirmier
} from '../infirmier.service';

import {
  CabinetMedical,
  CabinetMedicalService
} from '../../services/cabinet-medical.service';

import { getApiBaseUrl } from '../../config/api.config';

@Component({
  selector: 'app-infirmier-liste',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './infirmier-liste.component.html',
  styleUrls: ['./infirmier-liste.component.css']
})
export class InfirmierListeComponent implements OnInit {

  private readonly apiMedecins = `${getApiBaseUrl()}/medecins`;

  /** Tous les infirmiers en base (tous cabinets confondus) pour vérifier les IDs existants */
  private tousInfirmiers: Infirmier[] = [];

  /** Liste affichée (filtrée si médecin connecté avec cabinet) */
  infirmiers: Infirmier[] = [];
  cabinets: CabinetMedical[] = [];

  chargement = false;
  chargementCabinets = false;
  enregistrementEnCours = false;

  afficherFormulaire = false;
  modeModification = false;
  afficherDetails = false;

  infirmierSelectionne: Infirmier | null = null;

  erreur = '';
  erreurEmail = '';
  erreurMatricule = '';
  erreurCabinets = '';
  message = '';

  recherche = '';
  filtreStatut = 'TOUS';
  filtreCabinet = 'TOUS';

  infirmierForm: any = this.formulaireVide();

  // --- UTILISATEUR CONNECTÉ & CABINET DU MÉDECIN ---
  private utilisateurConnecte: any = null;
  roleUtilisateur = '';
  private cabinetMedecinId = '';
  private cabinetMedecinNom = '';
  private filtreCabinetMedecinActif = false;

  get estMedecin(): boolean {
    const role = this.roleUtilisateur.toUpperCase().replace(/^ROLE_/, '');
    return role === 'MEDECIN' || role.includes('MEDECIN');
  }

  constructor(
    private readonly infirmierService: InfirmierService,
    private readonly cabinetMedicalService: CabinetMedicalService,
    private readonly http: HttpClient
  ) {}

  ngOnInit(): void {
    this.chargerUtilisateurConnecte();
    this.chargerCabinets();
    this.chargerInfirmiers();
  }

  get nombreActifs(): number {
    return this.infirmiers.filter(i => i.actif).length;
  }

  get nombreInactifs(): number {
    return this.infirmiers.filter(i => !i.actif).length;
  }

  get infirmiersFiltres(): Infirmier[] {
    const terme = this.recherche.trim().toLowerCase();

    return this.infirmiers.filter(infirmier => {
      const texte = [
        infirmier.id ?? '',
        infirmier.nom,
        infirmier.prenom,
        infirmier.matricule,
        infirmier.email ?? '',
        infirmier.telephone ?? '',
        infirmier.cabinetMedical?.nom ?? ''
      ].join(' ').toLowerCase();

      const correspondRecherche =
        terme === '' || texte.includes(terme);

      const correspondStatut =
        this.filtreStatut === 'TOUS' ||
        (this.filtreStatut === 'ACTIF' && infirmier.actif) ||
        (this.filtreStatut === 'INACTIF' && !infirmier.actif);

      const cabinetId = infirmier.cabinetMedical?.id ?? '';

      const correspondCabinet =
        this.filtreCabinet === 'TOUS' ||
        cabinetId === this.filtreCabinet;

      return correspondRecherche &&
        correspondStatut &&
        correspondCabinet;
    });
  }

  private chargerUtilisateurConnecte(): void {
    this.utilisateurConnecte = null;
    this.roleUtilisateur = '';
    this.cabinetMedecinId = '';
    this.cabinetMedecinNom = '';
    this.filtreCabinetMedecinActif = false;

    try {
      const rawSession =
        sessionStorage.getItem('labconnect_user') ??
        localStorage.getItem('labconnect_user');

      if (!rawSession) {
        return;
      }

      this.utilisateurConnecte = JSON.parse(rawSession);

      this.roleUtilisateur = String(
        this.utilisateurConnecte?.role ??
        this.utilisateurConnecte?.typeUtilisateur ??
        this.utilisateurConnecte?.authorities?.[0]?.authority ??
        this.utilisateurConnecte?.authorities?.[0] ??
        ''
      ).toUpperCase();

      this.extraireInfosCabinetDepuisObjet(this.utilisateurConnecte);
    } catch (error) {
      console.error('Erreur lecture utilisateur connecté :', error);
    }
  }

  private extraireInfosCabinetDepuisObjet(source: any): void {
    if (!source) {
      return;
    }

    const cabObj =
      source?.cabinetMedical ??
      source?.cabinet ??
      source?.medecin?.cabinetMedical ??
      source?.medecin?.cabinet ??
      null;

    const rawId =
      cabObj?.id ??
      source?.cabinetMedicalId ??
      source?.cabinetId ??
      source?.idCabinet ??
      source?.medecin?.cabinetMedicalId ??
      source?.medecin?.cabinetId ??
      '';

    const rawNom =
      cabObj?.nom ??
      cabObj?.libelle ??
      source?.cabinetMedicalNom ??
      source?.cabinetNom ??
      source?.nomCabinet ??
      source?.medecin?.cabinetMedical?.nom ??
      source?.medecin?.cabinet?.nom ??
      '';

    if (rawId !== '' && rawId != null) {
      this.cabinetMedecinId = String(rawId).trim();
    }

    if (rawNom !== '' && rawNom != null) {
      this.cabinetMedecinNom = String(rawNom).trim().toLowerCase();
    }
  }

  private resoudreCabinetMedecin(): Observable<boolean> {
    this.filtreCabinetMedecinActif = false;

    if (!this.estMedecin) {
      return of(true);
    }

    if (this.cabinetMedecinId !== '' || this.cabinetMedecinNom !== '') {
      this.filtreCabinetMedecinActif = true;
      return of(true);
    }

    const userId =
      this.utilisateurConnecte?.id != null
        ? String(this.utilisateurConnecte.id).trim()
        : '';
    const userEmail = String(this.utilisateurConnecte?.email ?? '')
      .trim()
      .toLowerCase();

    return this.http.get<any>(this.apiMedecins, { withCredentials: true }).pipe(
      map((rep: any) => {
        const liste = Array.isArray(rep)
          ? rep
          : Array.isArray(rep?.content)
            ? rep.content
            : Array.isArray(rep?.data)
              ? rep.data
              : [];

        const medecin = liste.find((m: any) => {
          const mUserId = m?.utilisateur?.id ?? m?.user?.id ?? m?.userId ?? m?.utilisateurId;
          const mId = m?.id;
          const mEmail = String(
            m?.utilisateur?.email ?? m?.user?.email ?? m?.email ?? ''
          )
            .trim()
            .toLowerCase();

          return (
            (userId !== '' &&
              ((mUserId != null && String(mUserId).trim() === userId) ||
                (mId != null && String(mId).trim() === userId))) ||
            (userEmail !== '' && mEmail === userEmail)
          );
        });

        if (medecin) {
          this.extraireInfosCabinetDepuisObjet(medecin);
        }

        this.filtreCabinetMedecinActif =
          this.cabinetMedecinId !== '' || this.cabinetMedecinNom !== '';

        return true;
      }),
      catchError(err => {
        console.warn('Impossible de résoudre le cabinet du médecin :', err);
        this.filtreCabinetMedecinActif = false;
        return of(true);
      })
    );
  }

  private infirmierAppartientAuCabinetMedecin(infirmier: Infirmier): boolean {
    if (!this.estMedecin || !this.filtreCabinetMedecinActif) {
      return true;
    }

    const cabObj: any = infirmier?.cabinetMedical ?? (infirmier as any)?.cabinet ?? null;
    const cabId =
      cabObj?.id ??
      (typeof cabObj === 'string' ? cabObj : '') ??
      (infirmier as any)?.cabinetMedicalId ??
      (infirmier as any)?.cabinetId ??
      '';

    const cabNom = String(
      cabObj?.nom ??
      cabObj?.libelle ??
      (infirmier as any)?.cabinetMedicalNom ??
      (infirmier as any)?.cabinetNom ??
      ''
    )
      .trim()
      .toLowerCase();

    if (this.cabinetMedecinId !== '' && String(cabId).trim() === this.cabinetMedecinId) {
      return true;
    }

    if (this.cabinetMedecinNom !== '' && cabNom !== '') {
      if (
        cabNom === this.cabinetMedecinNom ||
        cabNom.includes(this.cabinetMedecinNom) ||
        this.cabinetMedecinNom.includes(cabNom)
      ) {
        return true;
      }
    }

    return false;
  }

  private formulaireVide(): any {
    return {
      id: '',
      matricule: '',
      nom: '',
      prenom: '',
      email: '',
      telephone: '',
      cabinetMedical: null,
      motDePasseHash: '',
      role: 'INFIRMIER',
      actif: true
    };
  }

  /**
   * Vérifie tous les IDs et matricules existants en base (tous cabinets confondus)
   * avant d'attribuer un nouvel identifiant INF-XXX.
   */
  private genererIdEtMatriculeUniques(): string {
    const idsEtMatriculesExistants = new Set<string>();

    for (const inf of this.tousInfirmiers) {
      if (inf.id) {
        idsEtMatriculesExistants.add(String(inf.id).trim().toUpperCase());
      }
      if (inf.matricule) {
        idsEtMatriculesExistants.add(String(inf.matricule).trim().toUpperCase());
      }
    }

    const numeros = Array.from(idsEtMatriculesExistants)
      .map(val => {
        const match = val.match(/^INF-(\d+)$/i);
        return match ? Number(match[1]) : 0;
      });

    let candidatNum = Math.max(0, ...numeros) + 1;
    let candidat = `INF-${String(candidatNum).padStart(3, '0')}`;

    while (idsEtMatriculesExistants.has(candidat.toUpperCase())) {
      candidatNum++;
      candidat = `INF-${String(candidatNum).padStart(3, '0')}`;
    }

    return candidat;
  }

  chargerCabinets(): void {
    this.chargementCabinets = true;
    this.erreurCabinets = '';

    this.cabinetMedicalService.obtenirTous().subscribe({
      next: (donnees: CabinetMedical[]) => {
        this.cabinets = Array.isArray(donnees) ? donnees : [];
        this.chargementCabinets = false;
        this.resoudreCabinetsDesInfirmiers();

        if (this.cabinets.length === 0) {
          this.erreurCabinets = 'Aucun cabinet médical trouvé.';
        }
      },
      error: (erreur: HttpErrorResponse) => {
        this.cabinets = [];
        this.chargementCabinets = false;
        this.erreurCabinets = this.messageErreur(
          erreur,
          'Impossible de charger les cabinets médicaux.'
        );
      }
    });
  }

  chargerInfirmiers(): void {
    this.chargement = true;
    this.erreur = '';

    this.resoudreCabinetMedecin()
      .pipe(switchMap(() => this.infirmierService.getInfirmiers()))
      .subscribe({
        next: (donnees: Infirmier[]) => {
          const liste = Array.isArray(donnees) ? donnees : [];
          this.tousInfirmiers = liste;

          this.infirmiers = this.estMedecin && this.filtreCabinetMedecinActif
            ? liste.filter(infirmier => this.infirmierAppartientAuCabinetMedecin(infirmier))
            : liste;

          this.chargement = false;
          this.resoudreCabinetsDesInfirmiers();
        },
        error: (erreur: HttpErrorResponse) => {
          this.tousInfirmiers = [];
          this.infirmiers = [];
          this.chargement = false;
          this.erreur = this.messageErreur(
            erreur,
            'Impossible de charger les infirmiers.'
          );
        }
      });
  }

  actualiser(): void {
    this.chargerUtilisateurConnecte();
    this.chargerCabinets();
    this.chargerInfirmiers();
  }

  reinitialiserFiltres(): void {
    this.recherche = '';
    this.filtreStatut = 'TOUS';
    this.filtreCabinet = 'TOUS';
  }

  private resoudreCabinetsDesInfirmiers(): void {
    if (this.infirmiers.length === 0) {
      return;
    }

    this.infirmiers = this.infirmiers.map(infirmier => {
      const cabinetActuel: any = infirmier.cabinetMedical;

      if (cabinetActuel && typeof cabinetActuel === 'object') {
        const cabinetTrouve = this.cabinets.find(
          cabinet => cabinet.id === cabinetActuel.id
        );

        return {
          ...infirmier,
          cabinetMedical: cabinetTrouve ?? cabinetActuel
        };
      }

      const cabinetId =
        typeof cabinetActuel === 'string'
          ? cabinetActuel
          : (infirmier as any).cabinetMedicalId ??
            (infirmier as any).cabinet_medical_id ??
            '';

      const cabinetTrouve = this.cabinets.find(
        cabinet => cabinet.id === cabinetId
      );

      return {
        ...infirmier,
        cabinetMedical: cabinetTrouve ?? null
      };
    });
  }

  nouveauInfirmier(): void {
    this.modeModification = false;
    this.infirmierForm = this.formulaireVide();

    // Rafraîchit la liste complète en base pour vérifier tous les IDs existants
    // avant d'attribuer le nouvel ID / matricule
    this.infirmierService.getInfirmiers().subscribe({
      next: (donnees: Infirmier[]) => {
        if (Array.isArray(donnees)) {
          this.tousInfirmiers = donnees;
        }
        const nouvelId = this.genererIdEtMatriculeUniques();
        this.infirmierForm.id = nouvelId;
        this.infirmierForm.matricule = nouvelId;
      },
      error: () => {
        const nouvelId = this.genererIdEtMatriculeUniques();
        this.infirmierForm.id = nouvelId;
        this.infirmierForm.matricule = nouvelId;
      }
    });

    if (this.estMedecin && this.cabinetMedecinId) {
      const cab = this.cabinets.find(c => String(c.id) === this.cabinetMedecinId) ?? {
        id: this.cabinetMedecinId,
        nom: this.cabinetMedecinNom
      };
      this.infirmierForm.cabinetMedical = cab;
    }

    this.erreur = '';
    this.erreurEmail = '';
    this.erreurMatricule = '';
    this.message = '';
    this.afficherFormulaire = true;
  }

  ajouterInfirmier(): void {
    this.nouveauInfirmier();
  }

  modifierInfirmier(infirmier: Infirmier): void {
    this.modeModification = true;
    this.erreur = '';
    this.erreurEmail = '';
    this.erreurMatricule = '';
    this.message = '';

    this.infirmierForm = {
      ...this.formulaireVide(),
      ...infirmier,
      cabinetMedical: infirmier.cabinetMedical ?? null,
      motDePasseHash: ''
    };

    this.afficherFormulaire = true;
  }

  modifierDepuisDetails(): void {
    if (!this.infirmierSelectionne) {
      return;
    }

    const infirmier = this.infirmierSelectionne;
    this.fermerDetails();
    this.modifierInfirmier(infirmier);
  }

  selectionnerCabinet(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const cabinetId = select.value;

    this.infirmierForm.cabinetMedical =
      this.cabinets.find(cabinet => cabinet.id === cabinetId) ?? null;
  }

  enregistrerInfirmier(): void {
    this.erreur = '';
    this.erreurEmail = '';
    this.erreurMatricule = '';
    this.message = '';

    const nom = this.infirmierForm.nom?.trim() || '';
    const prenom = this.infirmierForm.prenom?.trim() || '';
    const email = this.infirmierForm.email?.trim() || '';

    if (!nom || !prenom) {
      this.erreur = 'Veuillez renseigner le nom et le prénom.';
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.erreurEmail = 'Veuillez saisir une adresse e-mail valide.';
      this.erreur = this.erreurEmail;
      return;
    }

    if (!this.infirmierForm.cabinetMedical?.id) {
      this.erreur = 'Veuillez sélectionner un cabinet médical.';
      return;
    }

    const matricule = this.modeModification
      ? this.infirmierForm.matricule?.trim()
      : this.genererIdEtMatriculeUniques();

    if (!matricule) {
      this.erreur = 'Impossible de générer un identifiant unique.';
      return;
    }

    this.infirmierForm.matricule = matricule;

    const donnees: any = {
      matricule,
      nom,
      prenom,
      email,
      telephone: this.infirmierForm.telephone?.trim() || '',
      cabinetMedical: {
        id: this.infirmierForm.cabinetMedical.id
      },
      role: this.infirmierForm.role || 'INFIRMIER',
      actif: this.infirmierForm.actif ?? true
    };

    const motDePasse = this.infirmierForm.motDePasseHash?.trim();

    if (motDePasse) {
      donnees.motDePasseHash = motDePasse;
    }

    this.enregistrementEnCours = true;

    if (this.modeModification) {
      this.modifierEnBase(this.infirmierForm.id, donnees);
    } else {
      this.creerEnBase(donnees);
    }
  }

  private creerEnBase(donnees: any): void {
    const nouveau = donnees as NouveauInfirmier;

    this.infirmierService.ajouterInfirmier(nouveau).subscribe({
      next: () => {
        this.enregistrementEnCours = false;
        this.afficherFormulaire = false;
        this.infirmierForm = this.formulaireVide();
        this.erreur = '';
        this.erreurEmail = '';
        this.erreurMatricule = '';
        this.message = 'Infirmier ajouté avec succès.';
        this.chargerInfirmiers();
      },
      error: (erreur: HttpErrorResponse) => {
        this.enregistrementEnCours = false;
        const msg = this.messageErreur(
          erreur,
          'Impossible d’ajouter cet infirmier.',
          {
            id: this.infirmierForm?.id,
            email: donnees.email,
            matricule: donnees.matricule
          }
        );
        this.erreur = msg;
        if (this.estDoublonEmail(erreur)) {
          this.erreurEmail = msg;
        }
        if (this.estDoublonMatriculeOuId(erreur)) {
          this.erreurMatricule = msg;
        }
      }
    });
  }

  private modifierEnBase(id: string, donnees: any): void {
    if (!id) {
      this.enregistrementEnCours = false;
      this.erreur = 'Identifiant de l’infirmier introuvable.';
      return;
    }

    const infirmier = {
      ...donnees,
      id
    } as Infirmier;

    this.infirmierService.modifierInfirmier(id, infirmier).subscribe({
      next: () => {
        this.enregistrementEnCours = false;
        this.afficherFormulaire = false;
        this.infirmierForm = this.formulaireVide();
        this.erreur = '';
        this.erreurEmail = '';
        this.erreurMatricule = '';
        this.message = 'Infirmier modifié avec succès.';
        this.chargerInfirmiers();
      },
      error: (erreur: HttpErrorResponse) => {
        this.enregistrementEnCours = false;
        const msg = this.messageErreur(
          erreur,
          'Impossible de modifier cet infirmier.',
          {
            id,
            email: donnees.email,
            matricule: donnees.matricule
          }
        );
        this.erreur = msg;
        if (this.estDoublonEmail(erreur)) {
          this.erreurEmail = msg;
        }
        if (this.estDoublonMatriculeOuId(erreur)) {
          this.erreurMatricule = msg;
        }
      }
    });
  }

  supprimerInfirmier(infirmier: Infirmier): void {
    if (!infirmier?.id) {
      this.erreur = 'Identifiant de l’infirmier introuvable.';
      return;
    }

    const confirme = confirm(
      `Voulez-vous vraiment supprimer l’infirmier ${infirmier.prenom} ${infirmier.nom} ?`
    );

    if (!confirme) {
      return;
    }

    this.erreur = '';
    this.message = '';

    this.infirmierService.supprimerInfirmier(infirmier.id).subscribe({
      next: () => {
        this.message = 'Infirmier supprimé avec succès.';
        this.chargerInfirmiers();
      },
      error: (erreur: HttpErrorResponse) => {
        this.erreur = this.messageErreur(
          erreur,
          'Impossible de supprimer cet infirmier.'
        );
      }
    });
  }

  changerStatut(infirmier: Infirmier): void {
    if (!infirmier?.id) {
      this.erreur = 'Identifiant de l’infirmier introuvable.';
      return;
    }

    this.erreur = '';
    this.message = '';

    const operation = infirmier.actif
      ? this.infirmierService.desactiverInfirmier(infirmier.id)
      : this.infirmierService.activerInfirmier(infirmier.id);

    operation.subscribe({
      next: () => {
        this.message = infirmier.actif
          ? 'Infirmier désactivé avec succès.'
          : 'Infirmier activé avec succès.';

        this.chargerInfirmiers();
      },
      error: (erreur: HttpErrorResponse) => {
        this.erreur = this.messageErreur(
          erreur,
          'Impossible de modifier le statut de cet infirmier.'
        );
      }
    });
  }

  afficherDetail(infirmier: Infirmier): void {
    this.infirmierSelectionne = infirmier;
    this.afficherDetails = true;
  }

  fermerDetails(): void {
    this.afficherDetails = false;
    this.infirmierSelectionne = null;
  }

  fermerFormulaire(): void {
    this.afficherFormulaire = false;
    this.erreur = '';
    this.erreurEmail = '';
    this.erreurMatricule = '';
    this.enregistrementEnCours = false;
    this.infirmierForm = this.formulaireVide();
  }

  annuler(): void {
    this.fermerFormulaire();
  }

  private texteErreurBrut(erreur: HttpErrorResponse): string {
    return [
      erreur?.error?.message,
      erreur?.error?.detail,
      erreur?.error?.error,
      typeof erreur?.error === 'string' ? erreur.error : '',
      erreur?.message
    ]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .join(' ');
  }

  private estDoublonEmail(erreur: HttpErrorResponse): boolean {
    const lower = this.texteErreurBrut(erreur).toLowerCase();

    return (
      lower.includes('(email)=') ||
      lower.includes('uk6ldvumu3hqvnmmxy1b6lsxwqy') ||
      (lower.includes('email') &&
        (lower.includes('existe') ||
          lower.includes('duplicate') ||
          lower.includes('dupliquée') ||
          lower.includes('unique')))
    );
  }

  private estDoublonId(erreur: HttpErrorResponse): boolean {
    const lower = this.texteErreurBrut(erreur).toLowerCase();

    return (
      lower.includes('(id)=') ||
      lower.includes('infirmiers_pkey') ||
      lower.includes('utilisateurs_pkey') ||
      (lower.includes('id') &&
        (lower.includes('existe') ||
          lower.includes('duplicate') ||
          lower.includes('dupliquée') ||
          lower.includes('clé primaire') ||
          lower.includes('primary key')))
    );
  }

  private estDoublonMatricule(erreur: HttpErrorResponse): boolean {
    const lower = this.texteErreurBrut(erreur).toLowerCase();

    return (
      lower.includes('(matricule)=') ||
      (lower.includes('matricule') &&
        (lower.includes('existe') ||
          lower.includes('duplicate') ||
          lower.includes('dupliquée') ||
          lower.includes('unique')))
    );
  }

  private estDoublonMatriculeOuId(erreur: HttpErrorResponse): boolean {
    return this.estDoublonId(erreur) || this.estDoublonMatricule(erreur);
  }

  private messageErreur(
    erreur: HttpErrorResponse,
    messageParDefaut: string,
    contexte?: { id?: string; email?: string; matricule?: string }
  ): string {
    if (this.estDoublonEmail(erreur)) {
      const emailPropre = (contexte?.email ?? '').trim();
      return emailPropre
        ? `L'adresse e-mail « ${emailPropre} » est déjà utilisée par un autre compte.`
        : 'Cette adresse e-mail est déjà utilisée par un autre compte.';
    }

    if (this.estDoublonId(erreur)) {
      const idPropre = (contexte?.id ?? contexte?.matricule ?? '').trim();
      return idPropre
        ? `L'identifiant « ${idPropre} » est déjà utilisé par un autre infirmier (éventuellement dans un autre cabinet médical).`
        : "Cet identifiant est déjà utilisé par un autre infirmier (éventuellement dans un autre cabinet médical).";
    }

    if (this.estDoublonMatricule(erreur)) {
      const matPropre = (contexte?.matricule ?? '').trim();
      return matPropre
        ? `Le matricule « ${matPropre} » est déjà utilisé par un autre infirmier (éventuellement dans un autre cabinet médical).`
        : "Ce matricule est déjà utilisé par un autre infirmier (éventuellement dans un autre cabinet médical).";
    }

    const lower = this.texteErreurBrut(erreur).toLowerCase();
    if (
      erreur.status === 409 ||
      lower.includes('clé dupliquée') ||
      lower.includes('duplicate key') ||
      lower.includes('unique constraint')
    ) {
      return "Un infirmier avec cet identifiant ou ce matricule existe déjà (éventuellement dans un autre cabinet médical).";
    }

    if (erreur.status === 0) {
      return 'Serveur Spring Boot inaccessible. Vérifiez qu’il est démarré.';
    }

    if (erreur.status === 401) {
      return 'Votre session a expiré. Veuillez vous reconnecter.';
    }

    if (erreur.status === 403) {
      return 'Accès refusé. Vérifiez les autorisations de votre compte.';
    }

    if (
      erreur.error?.message &&
      !String(erreur.error.message).includes('could not execute statement')
    ) {
      return erreur.error.message;
    }

    if (
      typeof erreur.error === 'string' &&
      erreur.error.trim() &&
      !erreur.error.includes('could not execute statement')
    ) {
      return erreur.error;
    }

    return messageParDefaut;
  }
}