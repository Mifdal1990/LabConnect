import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

import {
  PersonnelLaboratoireService,
  PersonnelLaboratoire,
  LaboratoirePersonnel,
  LaboratoireAffectation
} from '../services/personnel-laboratoire.service';

@Component({
  selector: 'app-personnel-laboratoire',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './personnel-laboratoire.component.html',
  styleUrls: ['./personnel-laboratoire.component.css']
})
export class PersonnelLaboratoireComponent implements OnInit {

  personnels: PersonnelLaboratoire[] = [];
  laboratoires: LaboratoirePersonnel[] = [];

  chargement = false;
  chargementLaboratoires = false;
  enregistrement = false;

  erreur = '';
  erreurEmail = '';
  erreurMatricule = '';
  messageSucces = '';

  afficherFormulaire = false;
  modeModification = false;
  recherche = '';

  laboratoiresSelectionnes: string[] = [];

  private identifiantModification: string | null = null;

  readonly laboratoiresUrl: string;

  formulaire: PersonnelLaboratoire = this.nouveauPersonnel();

  constructor(
    private personnelService: PersonnelLaboratoireService,
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    const host = isPlatformBrowser(this.platformId)
      ? window.location.hostname
      : 'localhost';

    this.laboratoiresUrl = `https://${host}:8084/api/laboratoires`;
  }

  ngOnInit(): void {
    this.chargerPersonnels();
    this.chargerLaboratoires();
  }

  get nombreTotal(): number {
    return this.personnels.length;
  }

  get nombreActifs(): number {
    return this.personnels.filter(p => p.actif === true).length;
  }

  get nombreInactifs(): number {
    return this.personnels.filter(p => p.actif === false).length;
  }

  get personnelsFiltres(): PersonnelLaboratoire[] {
    const terme = this.recherche.trim().toLowerCase();

    if (!terme) {
      return this.personnels;
    }

    return this.personnels.filter(p => {
      const laboratoires = this.nomLaboratoires(p).toLowerCase();

      return (
        (p.id ?? '').toLowerCase().includes(terme) ||
        (p.nom ?? '').toLowerCase().includes(terme) ||
        (p.prenom ?? '').toLowerCase().includes(terme) ||
        (p.email ?? '').toLowerCase().includes(terme) ||
        (p.telephone ?? '').toLowerCase().includes(terme) ||
        (p.matriculeLabo ?? '').toLowerCase().includes(terme) ||
        (p.specialiteAnalyse ?? '').toLowerCase().includes(terme) ||
        laboratoires.includes(terme)
      );
    });
  }

  private nouveauPersonnel(): PersonnelLaboratoire {
    return {
      nom: '',
      prenom: '',
      email: '',
      telephone: '',
      actif: true,
      role: 'PERSONNEL_LABO',
      matriculeLabo: '',
      specialiteAnalyse: '',
      motDePasseHash: '',
      laboratoires: []
    };
  }

  chargerLaboratoires(): void {
    this.chargementLaboratoires = true;

    this.http.get<LaboratoirePersonnel[]>(
      `${this.laboratoiresUrl}/actifs`,
      { withCredentials: true }
    ).subscribe({
      next: donnees => {
        this.laboratoires = Array.isArray(donnees)
          ? donnees.filter(l => l && l.actif === true)
          : [];

        this.chargementLaboratoires = false;
      },
      error: err => {
        console.error('Erreur chargement laboratoires :', err);

        this.erreur = this.messageErreur(
          err,
          'Impossible de charger les laboratoires actifs.'
        );

        this.chargementLaboratoires = false;
      }
    });
  }

  chargerPersonnels(): void {
    this.chargement = true;
    this.erreur = '';

    this.personnelService.getAll().subscribe({
      next: donnees => {
        this.personnels = Array.isArray(donnees)
          ? donnees.map(p => ({
              ...p,
              actif: p.actif ?? true,
              laboratoires: Array.isArray(p.laboratoires)
                ? p.laboratoires
                : []
            }))
          : [];

        this.chargement = false;
      },
      error: err => {
        console.error('Erreur chargement personnels :', err);

        this.erreur = this.messageErreur(
          err,
          'Impossible de charger les personnels.'
        );

        this.chargement = false;
      }
    });
  }

  ouvrirAjout(): void {
    this.formulaire = this.nouveauPersonnel();
    this.laboratoiresSelectionnes = [];

    this.modeModification = false;
    this.identifiantModification = null;
    this.afficherFormulaire = true;

    this.erreur = '';
    this.erreurEmail = '';
    this.erreurMatricule = '';
    this.messageSucces = '';
  }

  ouvrirModification(personnel: PersonnelLaboratoire): void {
    if (!personnel.id) {
      this.erreur = 'Identifiant du personnel introuvable.';
      return;
    }

    this.formulaire = {
      ...personnel,
      nom: personnel.nom ?? '',
      prenom: personnel.prenom ?? '',
      email: personnel.email ?? '',
      telephone: personnel.telephone ?? '',
      actif: personnel.actif ?? true,
      matriculeLabo: personnel.matriculeLabo ?? '',
      specialiteAnalyse: personnel.specialiteAnalyse ?? '',
      motDePasseHash: '',
      laboratoires: personnel.laboratoires ?? []
    };

    this.laboratoiresSelectionnes = (
      personnel.laboratoires ?? []
    )
      .map(l => l.id)
      .filter((id): id is string => !!id);

    this.modeModification = true;
    this.identifiantModification = personnel.id;
    this.afficherFormulaire = true;

    this.erreur = '';
    this.erreurEmail = '';
    this.erreurMatricule = '';
    this.messageSucces = '';
  }

  estSelectionne(id: string): boolean {
    return this.laboratoiresSelectionnes.includes(id);
  }

  changerSelectionLaboratoire(id: string, coche: boolean): void {
    if (coche) {
      if (!this.laboratoiresSelectionnes.includes(id)) {
        this.laboratoiresSelectionnes = [
          ...this.laboratoiresSelectionnes,
          id
        ];
      }
    } else {
      this.laboratoiresSelectionnes =
        this.laboratoiresSelectionnes.filter(x => x !== id);
    }
  }

  nomLaboratoires(personnel: PersonnelLaboratoire): string {
    const noms = (personnel.laboratoires ?? [])
      .map(l => l.nom || l.id)
      .filter(Boolean);

    return noms.length ? noms.join(', ') : 'Aucun laboratoire';
  }

  fermerFormulaire(): void {
    if (this.enregistrement) {
      return;
    }

    this.afficherFormulaire = false;
    this.formulaire = this.nouveauPersonnel();
    this.laboratoiresSelectionnes = [];

    this.modeModification = false;
    this.identifiantModification = null;
    this.erreur = '';
    this.erreurEmail = '';
    this.erreurMatricule = '';
  }

  enregistrer(): void {
    if (this.enregistrement) {
      return;
    }

    this.erreur = '';
    this.erreurEmail = '';
    this.erreurMatricule = '';
    this.messageSucces = '';

    const nom = (this.formulaire.nom ?? '').trim();
    const prenom = (this.formulaire.prenom ?? '').trim();
    const email = (this.formulaire.email ?? '').trim();
    const matricule = (this.formulaire.matriculeLabo ?? '').trim();
    const telephone = (this.formulaire.telephone ?? '').trim();
    const specialiteAnalyse =
      (this.formulaire.specialiteAnalyse ?? '').trim();

    const motDePasse = String(
      this.formulaire.motDePasseHash ?? ''
    ).trim();

    if (!nom || !prenom || !email || !matricule) {
      this.erreur =
        'Le nom, le prénom, l’e-mail et le matricule sont obligatoires.';
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.erreurEmail = 'Veuillez saisir une adresse e-mail valide.';
      this.erreur = this.erreurEmail;
      return;
    }

    if (!this.modeModification && !motDePasse) {
      this.erreur = 'Le mot de passe est obligatoire.';
      return;
    }

    if (motDePasse && motDePasse.length < 8) {
      this.erreur =
        'Le mot de passe doit contenir au moins 8 caractères.';
      return;
    }

    if (this.laboratoiresSelectionnes.length === 0) {
      this.erreur = 'Sélectionnez au moins un laboratoire.';
      return;
    }

    const laboratoiresAffectes: LaboratoireAffectation[] =
      this.laboratoiresSelectionnes.map(id => ({ id }));

    const donnees: PersonnelLaboratoire = {
      nom,
      prenom,
      email,
      telephone,
      matriculeLabo: matricule,
      specialiteAnalyse,
      actif: this.formulaire.actif ?? true,
      role: 'PERSONNEL_LABO',
      laboratoires: laboratoiresAffectes
    };

    if (motDePasse) {
      donnees.motDePasseHash = motDePasse;
    }

    const estModification = this.modeModification;
    const id = this.identifiantModification;

    if (estModification && !id) {
      this.erreur = 'Impossible de retrouver le personnel à modifier.';
      return;
    }

    this.enregistrement = true;

    const requete = estModification
      ? this.personnelService.modifier(id as string, donnees)
      : this.personnelService.ajouter(donnees);

    requete.subscribe({
      next: () => {
        this.enregistrement = false;
        this.afficherFormulaire = false;
        this.formulaire = this.nouveauPersonnel();
        this.laboratoiresSelectionnes = [];

        this.modeModification = false;
        this.identifiantModification = null;
        this.erreur = '';
        this.erreurEmail = '';
        this.erreurMatricule = '';

        this.messageSucces = estModification
          ? 'Personnel modifié avec succès.'
          : 'Personnel ajouté avec succès.';

        this.chargerPersonnels();
      },
      error: err => {
        console.error('Erreur enregistrement personnel :', err);

        const msg = this.messageErreur(
          err,
          estModification
            ? 'Impossible de modifier ce personnel.'
            : 'Impossible d’ajouter ce personnel.',
          { email, matricule }
        );

        this.erreur = msg;
        if (this.estDoublonEmail(err)) {
          this.erreurEmail = msg;
        }
        if (this.estDoublonMatricule(err)) {
          this.erreurMatricule = msg;
        }

        this.enregistrement = false;
      }
    });
  }

  changerStatut(personnel: PersonnelLaboratoire): void {
    if (!personnel.id) {
      this.erreur = 'Identifiant du personnel introuvable.';
      return;
    }

    this.erreur = '';
    this.messageSucces = '';

    const etaitActif = personnel.actif === true;

    const requete = etaitActif
      ? this.personnelService.desactiver(personnel.id)
      : this.personnelService.activer(personnel.id);

    requete.subscribe({
      next: () => {
        this.messageSucces = etaitActif
          ? 'Personnel désactivé avec succès.'
          : 'Personnel activé avec succès.';

        this.chargerPersonnels();
      },
      error: err => {
        console.error('Erreur changement statut :', err);

        this.erreur = this.messageErreur(
          err,
          'Impossible de modifier le statut du personnel.'
        );
      }
    });
  }

  supprimer(personnel: PersonnelLaboratoire): void {
    if (!personnel.id) {
      this.erreur = 'Identifiant du personnel introuvable.';
      return;
    }

    const confirmation = confirm(
      `Voulez-vous vraiment supprimer ${personnel.prenom} ${personnel.nom} ?`
    );

    if (!confirmation) {
      return;
    }

    this.erreur = '';
    this.messageSucces = '';

    this.personnelService.supprimer(personnel.id).subscribe({
      next: () => {
        this.messageSucces = 'Personnel supprimé avec succès.';
        this.chargerPersonnels();
      },
      error: err => {
        console.error('Erreur suppression personnel :', err);

        this.erreur = this.messageErreur(
          err,
          'Impossible de supprimer ce personnel.'
        );
      }
    });
  }

  private texteErreurBrut(err: any): string {
    return [
      err?.error?.message,
      err?.error?.detail,
      err?.error?.error,
      typeof err?.error === 'string' ? err.error : '',
      err?.message
    ]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .join(' ');
  }

  private estDoublonEmail(err: any): boolean {
    const lower = this.texteErreurBrut(err).toLowerCase();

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

  private estDoublonMatricule(err: any): boolean {
    const lower = this.texteErreurBrut(err).toLowerCase();

    return (
      lower.includes('(matricule_labo)=') ||
      lower.includes('(matriculelabo)=') ||
      lower.includes('matricule') &&
        (lower.includes('existe') ||
          lower.includes('duplicate') ||
          lower.includes('dupliquée') ||
          lower.includes('unique'))
    );
  }

  private messageErreur(
    err: any,
    messageDefaut: string,
    contexte?: { email?: string; matricule?: string }
  ): string {
    if (this.estDoublonEmail(err)) {
      const emailPropre = (contexte?.email ?? '').trim();
      return emailPropre
        ? `L'adresse e-mail « ${emailPropre} » est déjà utilisée par un autre compte.`
        : 'Cette adresse e-mail est déjà utilisée par un autre compte.';
    }

    if (this.estDoublonMatricule(err)) {
      const matPropre = (contexte?.matricule ?? '').trim();
      return matPropre
        ? `Le matricule « ${matPropre} » est déjà utilisé par un autre membre du personnel.`
        : 'Ce matricule est déjà utilisé par un autre membre du personnel.';
    }

    const lower = this.texteErreurBrut(err).toLowerCase();
    if (
      err?.status === 409 ||
      lower.includes('clé dupliquée') ||
      lower.includes('duplicate key') ||
      lower.includes('unique constraint')
    ) {
      return 'Cette valeur existe déjà dans le système (doublon détecté). Veuillez vérifier vos informations.';
    }

    const message =
      err?.error?.message ??
      err?.error?.detail ??
      err?.error?.error ??
      err?.message;

    if (
      typeof message === 'string' &&
      message.trim() &&
      !message.includes('could not execute statement')
    ) {
      return message;
    }

    if (err?.status === 0) {
      return 'Backend inaccessible. Vérifiez HTTPS, le certificat SSL, le port 8084 et CORS.';
    }

    if (err?.status === 401 || err?.status === 403) {
      return `Accès refusé par Spring Security (HTTP ${err.status}).`;
    }

    if (err?.status === 400) {
      return 'Données invalides. Vérifiez le contenu envoyé au backend et les champs obligatoires.';
    }

    return `${messageDefaut} HTTP ${err?.status ?? 'inconnu'}.`;
  }
}