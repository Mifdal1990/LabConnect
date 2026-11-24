import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, catchError, map, of, switchMap } from 'rxjs';

import { CabinetMedicalRef, Patient, PatientService } from '../patient.service';
import {
  CabinetMedical,
  CabinetMedicalService
} from '../../services/cabinet-medical.service';
import { getApiBaseUrl } from '../../config/api.config';

@Component({
  selector: 'app-patient-liste',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './patient-liste.component.html',
  styleUrls: ['./patient-liste.component.css']
})
export class PatientListeComponent implements OnInit {

  private readonly apiBase = getApiBaseUrl();
  private readonly apiMedecins = `${this.apiBase}/medecins`;
  private readonly apiInfirmiers = `${this.apiBase}/infirmiers`;

  patients: Patient[] = [];
  cabinets: CabinetMedical[] = [];

  loading = false;
  chargementCabinets = false;
  message = '';
  error = '';
  modeModification = false;
  afficherFormulaire = false;

  // Recherche et séparation multi-cabinets
  recherche = '';
  filtreCabinet = 'TOUS';

  // Filtrage automatique si l'utilisateur connecté est un médecin ou un infirmier
  private utilisateurConnecte: any = null;
  roleUtilisateur = '';
  private cabinetUtilisateurId = '';
  private cabinetUtilisateurNom = '';
  private filtreCabinetActif = false;

  get estMedecin(): boolean {
    const role = this.roleUtilisateur.toUpperCase().replace(/^ROLE_/, '');
    return role === 'MEDECIN' || role.includes('MEDECIN');
  }

  get estInfirmier(): boolean {
    const role = this.roleUtilisateur.toUpperCase().replace(/^ROLE_/, '');
    return role === 'INFIRMIER' || role.includes('INFIRMIER');
  }

  get estRestreintAuCabinet(): boolean {
    return this.estMedecin || this.estInfirmier;
  }

  patient: Patient = this.nouveauPatient();

  constructor(
    private readonly patientService: PatientService,
    private readonly cabinetMedicalService: CabinetMedicalService,
    private readonly http: HttpClient
  ) {}

  ngOnInit(): void {
    this.chargerUtilisateurConnecte();
    this.chargerCabinets();
    this.chargerPatients();
  }

  ouvrirNouveauPatient(): void {
    this.modeModification = false;
    this.message = '';
    this.error = '';
    this.patient = this.nouveauPatient();
    this.afficherFormulaire = true;
  }

  fermerFormulaire(): void {
    this.afficherFormulaire = false;
    this.modeModification = false;
    this.error = '';
    this.patient = this.nouveauPatient();
  }

  private extraireCabinetsPatient(p: Patient): CabinetMedicalRef[] {
    const liste: CabinetMedicalRef[] = [];

    if (Array.isArray(p?.cabinetsMedicaux)) {
      for (const c of p.cabinetsMedicaux) {
        if (c && (c.id || c.nom)) {
          liste.push({ id: String(c.id ?? ''), nom: c.nom });
        }
      }
    }

    const cabPrincipal: any = p?.cabinetMedical ?? (p as any)?.cabinet ?? null;
    if (cabPrincipal) {
      const id = String(cabPrincipal.id ?? (typeof cabPrincipal === 'string' ? cabPrincipal : ''));
      const nom = typeof cabPrincipal === 'object' ? (cabPrincipal.nom ?? cabPrincipal.libelle) : undefined;
      if (id || nom) {
        liste.push({ id, nom });
      }
    }

    const uniques = new Map<string, CabinetMedicalRef>();
    for (const item of liste) {
      const cle = (item.id || item.nom || '').trim().toLowerCase();
      if (cle && !uniques.has(cle)) {
        uniques.set(cle, item);
      }
    }
    return Array.from(uniques.values());
  }

  libelleCabinetsPatient(p: Patient): string {
    const cabs = this.extraireCabinetsPatient(p);
    if (cabs.length === 0) return 'Non affecté';

    const noms = cabs.map(c => {
      if (c.nom && c.nom.trim()) return c.nom.trim();
      const trouve = this.cabinets.find(cb => String(cb.id) === String(c.id));
      return trouve?.nom || c.id;
    });

    return noms.join(', ');
  }

  private patientCorrespondAuCabinet(p: Patient, cabinetIdFiltre: string): boolean {
    if (!cabinetIdFiltre || cabinetIdFiltre === 'TOUS') {
      return true;
    }

    const cibleId = String(cabinetIdFiltre).trim();
    const cibleNom = String(
      this.cabinets.find(c => String(c.id).trim() === cibleId)?.nom ?? ''
    )
      .trim()
      .toLowerCase();

    const cabs = this.extraireCabinetsPatient(p);
    return cabs.some(c => {
      const cId = String(c.id ?? '').trim();
      const cNom = String(c.nom ?? '').trim().toLowerCase();
      return (
        (cId !== '' && cId === cibleId) ||
        (cNom !== '' && cibleNom !== '' && cNom === cibleNom)
      );
    });
  }

  get patientsFiltres(): Patient[] {
    const terme = this.recherche.trim().toLowerCase();

    return this.patients.filter(p => {
      const texte = [
        p.id,
        p.nom,
        p.prenom,
        p.cin ?? '',
        p.telephone ?? '',
        p.email ?? '',
        p.numSecuriteSociale ?? '',
        p.mutuelle ?? '',
        p.ville ?? '',
        p.groupeSanguin ?? '',
        p.allergies ?? '',
        this.libelleCabinetsPatient(p)
      ].join(' ').toLowerCase();

      const matchRecherche = !terme || texte.includes(terme);
      const matchCabinet = this.patientCorrespondAuCabinet(p, this.filtreCabinet);

      return matchRecherche && matchCabinet;
    });
  }

  private trouverCabinetCorrespondant(): CabinetMedical | null {
    if (!this.cabinets || this.cabinets.length === 0) {
      return this.cabinetUtilisateurId || this.cabinetUtilisateurNom
        ? ({
            id: this.cabinetUtilisateurId,
            nom: this.cabinetUtilisateurNom
          } as CabinetMedical)
        : null;
    }

    if (this.cabinetUtilisateurId) {
      const parId = this.cabinets.find(
        c => String(c.id).trim() === this.cabinetUtilisateurId
      );
      if (parId) return parId;
    }

    if (this.cabinetUtilisateurNom) {
      const parNom = this.cabinets.find(c => {
        const nomCab = String(c.nom ?? '').trim().toLowerCase();
        return (
          nomCab === this.cabinetUtilisateurNom ||
          nomCab.includes(this.cabinetUtilisateurNom) ||
          this.cabinetUtilisateurNom.includes(nomCab)
        );
      });
      if (parNom) return parNom;
    }

    if (this.estRestreintAuCabinet && this.cabinets.length === 1) {
      return this.cabinets[0];
    }

    return null;
  }

  private appliquerCabinetAutomatique(): void {
    if (this.modeModification) return;

    const cabinetAuto = this.trouverCabinetCorrespondant();
    if (cabinetAuto) {
      this.patient = {
        ...this.patient,
        cabinetMedical: cabinetAuto,
        cabinetsMedicaux: [{ id: String(cabinetAuto.id), nom: cabinetAuto.nom }]
      };
    }
  }

  nouveauPatient(): Patient {
    const cabinetDefaut = this.trouverCabinetCorrespondant();

    return {
      id: '',
      nom: '',
      prenom: '',
      cin: '',
      dateNaissance: '',
      genre: 'HOMME',
      numSecuriteSociale: '',
      mutuelle: '',
      telephone: '',
      email: '',
      adresse: '',
      ville: '',
      poids: null,
      taille: null,
      groupeSanguin: '',
      allergies: '',
      cabinetMedical: cabinetDefaut,
      cabinetsMedicaux: cabinetDefaut
        ? [{ id: String(cabinetDefaut.id), nom: cabinetDefaut.nom }]
        : []
    };
  }

  private chargerUtilisateurConnecte(): void {
    this.utilisateurConnecte = null;
    this.roleUtilisateur = '';
    this.cabinetUtilisateurId = '';
    this.cabinetUtilisateurNom = '';
    this.filtreCabinetActif = false;

    try {
      const raw =
        sessionStorage.getItem('labconnect_user') ??
        localStorage.getItem('labconnect_user');
      if (!raw) return;

      this.utilisateurConnecte = JSON.parse(raw);
      this.roleUtilisateur = String(
        this.utilisateurConnecte?.role ??
        this.utilisateurConnecte?.typeUtilisateur ??
        this.utilisateurConnecte?.authorities?.[0]?.authority ??
        this.utilisateurConnecte?.authorities?.[0] ??
        ''
      ).toUpperCase();

      this.extraireInfosCabinet(this.utilisateurConnecte);
    } catch {
      this.utilisateurConnecte = null;
    }
  }

  private extraireInfosCabinet(source: any): void {
    if (!source) return;

    const cab =
      source?.cabinetMedical ??
      source?.cabinet ??
      source?.medecin?.cabinetMedical ??
      source?.medecin?.cabinet ??
      source?.infirmier?.cabinetMedical ??
      source?.infirmier?.cabinet ??
      null;

    const rawId =
      cab?.id ??
      source?.cabinetMedicalId ??
      source?.cabinetId ??
      source?.idCabinet ??
      source?.medecin?.cabinetMedicalId ??
      source?.infirmier?.cabinetMedicalId ??
      '';

    const rawNom =
      cab?.nom ??
      cab?.libelle ??
      source?.cabinetMedicalNom ??
      source?.cabinetNom ??
      source?.nomCabinet ??
      source?.medecin?.cabinetMedical?.nom ??
      source?.infirmier?.cabinetMedical?.nom ??
      '';

    if (rawId !== '' && rawId != null) {
      this.cabinetUtilisateurId = String(rawId).trim();
    }
    if (rawNom !== '' && rawNom != null) {
      this.cabinetUtilisateurNom = String(rawNom).trim().toLowerCase();
    }
  }

  private resoudreCabinetUtilisateur(): Observable<boolean> {
    this.filtreCabinetActif = false;

    if (!this.estRestreintAuCabinet) {
      return of(true);
    }

    if (this.cabinetUtilisateurId !== '' || this.cabinetUtilisateurNom !== '') {
      this.filtreCabinetActif = true;
      return of(true);
    }

    const endpoint = this.estMedecin ? this.apiMedecins : this.apiInfirmiers;
    const userId =
      this.utilisateurConnecte?.id != null
        ? String(this.utilisateurConnecte.id).trim()
        : '';
    const userEmail = String(this.utilisateurConnecte?.email ?? '')
      .trim()
      .toLowerCase();

    return this.http.get<any>(endpoint, { withCredentials: true }).pipe(
      map((rep: any) => {
        const liste = Array.isArray(rep)
          ? rep
          : Array.isArray(rep?.content)
            ? rep.content
            : Array.isArray(rep?.data)
              ? rep.data
              : [];

        const profil = liste.find((item: any) => {
          const itemUserId =
            item?.utilisateur?.id ?? item?.user?.id ?? item?.userId ?? item?.utilisateurId;
          const itemId = item?.id;
          const itemEmail = String(
            item?.utilisateur?.email ?? item?.user?.email ?? item?.email ?? ''
          )
            .trim()
            .toLowerCase();

          return (
            (userId !== '' &&
              ((itemUserId != null && String(itemUserId).trim() === userId) ||
                (itemId != null && String(itemId).trim() === userId))) ||
            (userEmail !== '' && itemEmail === userEmail)
          );
        });

        if (profil) {
          this.extraireInfosCabinet(profil);
        }

        this.filtreCabinetActif =
          this.cabinetUtilisateurId !== '' || this.cabinetUtilisateurNom !== '';
        return true;
      }),
      catchError(() => {
        this.filtreCabinetActif = false;
        return of(true);
      })
    );
  }

  private patientAppartientAuCabinetUtilisateur(p: Patient): boolean {
    if (!this.estRestreintAuCabinet || !this.filtreCabinetActif) {
      return true;
    }

    const cabs = this.extraireCabinetsPatient(p);
    return cabs.some(c => {
      const cabId = String(c.id ?? '').trim();
      const cabNom = String(c.nom ?? '').trim().toLowerCase();

      if (this.cabinetUtilisateurId !== '' && cabId === this.cabinetUtilisateurId) {
        return true;
      }

      if (this.cabinetUtilisateurNom !== '' && cabNom !== '') {
        if (
          cabNom === this.cabinetUtilisateurNom ||
          cabNom.includes(this.cabinetUtilisateurNom) ||
          this.cabinetUtilisateurNom.includes(cabNom)
        ) {
          return true;
        }
      }

      return false;
    });
  }

  chargerCabinets(): void {
    this.chargementCabinets = true;
    this.cabinetMedicalService.obtenirTous().subscribe({
      next: (data: CabinetMedical[]) => {
        this.cabinets = Array.isArray(data) ? data : [];
        this.chargementCabinets = false;
        this.appliquerCabinetAutomatique();
      },
      error: () => {
        this.cabinets = [];
        this.chargementCabinets = false;
      }
    });
  }

  // READ
  chargerPatients(): void {
    this.loading = true;
    this.error = '';

    this.resoudreCabinetUtilisateur()
      .pipe(
        switchMap(() => {
          this.appliquerCabinetAutomatique();
          return this.patientService.getPatients();
        })
      )
      .subscribe({
        next: (data: Patient[]) => {
          const liste = data ?? [];
          this.patients =
            this.estRestreintAuCabinet && this.filtreCabinetActif
              ? liste.filter(p => this.patientAppartientAuCabinetUtilisateur(p))
              : liste;
          this.loading = false;
        },
        error: (err: HttpErrorResponse) => {
          this.loading = false;
          this.afficherErreur(
            err,
            'Impossible de charger les patients.'
          );
        }
      });
  }

  onCabinetSelectChange(cabinetId: string): void {
    const trouve =
      this.cabinets.find(c => String(c.id) === String(cabinetId)) ?? null;
    this.patient.cabinetMedical = trouve;
    this.patient.cabinetsMedicaux = trouve
      ? [{ id: String(trouve.id), nom: trouve.nom }]
      : [];
  }

  selectionnerCabinetFormulaire(event: Event): void {
    const cabinetId = (event.target as HTMLSelectElement).value;
    this.onCabinetSelectChange(cabinetId);
  }

  // CREATE et UPDATE (rattache automatiquement le cabinet si le patient existe déjà côté serveur)
  enregistrerPatient(): void {
    this.message = '';
    this.error = '';

    if (!this.patient.nom.trim()) {
      this.error = 'Le nom est obligatoire.';
      return;
    }

    if (!this.patient.prenom.trim()) {
      this.error = 'Le prénom est obligatoire.';
      return;
    }

    if (!this.patient.cabinetMedical?.id) {
      this.error = 'Veuillez sélectionner un cabinet médical.';
      return;
    }

    const poidsVal =
      this.patient.poids != null && String(this.patient.poids).trim() !== ''
        ? Number(this.patient.poids)
        : null;

    const tailleVal =
      this.patient.taille != null && String(this.patient.taille).trim() !== ''
        ? Number(this.patient.taille)
        : null;

    const cabinetId = String(this.patient.cabinetMedical.id);

    const donnees: Partial<Patient> = {
      nom: this.patient.nom.trim(),
      prenom: this.patient.prenom.trim(),
      cin: this.patient.cin?.trim() || '',
      dateNaissance: this.patient.dateNaissance || '',
      genre: this.patient.genre || '',
      numSecuriteSociale: this.patient.numSecuriteSociale?.trim() || '',
      mutuelle: this.patient.mutuelle?.trim() || '',
      telephone: this.patient.telephone?.trim() || '',
      email: this.patient.email?.trim() || '',
      adresse: this.patient.adresse?.trim() || '',
      ville: this.patient.ville?.trim() || '',
      poids: poidsVal != null && Number.isFinite(poidsVal) ? poidsVal : null,
      taille: tailleVal != null && Number.isFinite(tailleVal) ? tailleVal : null,
      groupeSanguin: this.patient.groupeSanguin || '',
      allergies: this.patient.allergies?.trim() || '',
      cabinetMedical: { id: cabinetId },
      cabinetsMedicaux: [{ id: cabinetId }]
    };

    this.loading = true;

    if (this.modeModification) {
      const id = this.patient.id;

      this.patientService.modifierPatient(id, donnees).subscribe({
        next: () => {
          this.loading = false;
          this.message = `Patient ${id} modifié avec succès.`;
          this.viderFormulaire();
          this.chargerPatients();
        },
        error: (err: HttpErrorResponse) => {
          this.loading = false;
          this.afficherErreur(
            err,
            'Erreur lors de la modification du patient.'
          );
        }
      });

    } else {
      // L'ID est généré automatiquement côté serveur (ou le patient existant est rattaché à ce cabinet).
      this.patientService.ajouterPatient(donnees).subscribe({
        next: (nouveau: Patient) => {
          this.loading = false;
          this.message =
            `Patient enregistré / rattaché avec succès. ID : ${nouveau.id}`;

          this.viderFormulaire();
          this.chargerPatients();
        },
        error: (err: HttpErrorResponse) => {
          this.loading = false;
          this.afficherErreur(
            err,
            "Erreur lors de l'ajout du patient."
          );
        }
      });
    }
  }

  modifierPatient(p: Patient): void {
    const cabs = this.extraireCabinetsPatient(p);
    const cabinetCourant =
      this.estRestreintAuCabinet && this.cabinetUtilisateurId
        ? cabs.find(c => String(c.id) === this.cabinetUtilisateurId) ?? cabs[0] ?? null
        : cabs[0] ?? null;

    this.patient = {
      ...this.nouveauPatient(),
      ...p,
      dateNaissance: p.dateNaissance || '',
      genre: p.genre || 'HOMME',
      numSecuriteSociale: p.numSecuriteSociale || '',
      telephone: p.telephone || '',
      poids: p.poids ?? null,
      taille: p.taille ?? null,
      cabinetMedical: cabinetCourant,
      cabinetsMedicaux: cabs
    };

    this.modeModification = true;
    this.afficherFormulaire = true;
    this.message = '';
    this.error = '';
  }

  supprimerPatient(id: string): void {
    if (!confirm(`Voulez-vous supprimer le patient ${id} ?`)) {
      return;
    }

    this.loading = true;
    this.message = '';
    this.error = '';

    this.patientService.supprimerPatient(id).subscribe({
      next: () => {
        this.loading = false;
        this.message = `Patient ${id} supprimé avec succès.`;

        if (this.patient.id === id) {
          this.viderFormulaire();
        }

        this.chargerPatients();
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.afficherErreur(
          err,
          'Erreur lors de la suppression du patient.'
        );
      }
    });
  }

  viderFormulaire(): void {
    this.modeModification = false;
    this.afficherFormulaire = false;
    this.patient = this.nouveauPatient();
    this.error = '';
  }

  private afficherErreur(
    err: HttpErrorResponse,
    messageDefaut: string
  ): void {
    const messageBackend = err.error?.message;

    if (
      typeof messageBackend === 'string' &&
      messageBackend.trim()
    ) {
      this.error = messageBackend;
    } else if (err.status === 0) {
      this.error =
        'Backend inaccessible. Vérifiez Spring Boot.';
    } else if (err.status === 401 || err.status === 403) {
      this.error =
        'Accès refusé. Vérifiez votre connexion et vos permissions.';
    } else {
      this.error = `${messageDefaut} HTTP ${err.status}.`;
    }

    console.error('Erreur CRUD Patients :', err);
  }
}