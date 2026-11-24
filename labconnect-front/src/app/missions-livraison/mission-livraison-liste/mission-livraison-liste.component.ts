import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { RouterLink } from '@angular/router';

import {
  MissionLivraisonService,
  MissionLivraison,
  EchantillonMission,
  StatutMissionLivraison
} from '../mission-livraison.service';

@Component({
  selector: 'app-mission-livraison-liste',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './mission-livraison-liste.component.html',
  styleUrl: './mission-livraison-liste.component.css'
})
export class MissionLivraisonListeComponent implements OnInit {

  private readonly service = inject(MissionLivraisonService);

  missions: MissionLivraison[] = [];
  echantillons: EchantillonMission[] = [];

  missionEchantillonsId: string | null = null;

  chargementEchantillons = false;
  actionEnCours = false;
  chargement = false;

  recherche = '';

  statutFiltre: 'TOUS' | StatutMissionLivraison = 'TOUS';

  erreur = '';
  succes = '';

  // =========================================================
  // VÉRIFICATION DU RÔLE AGENT DE LIVRAISON / LIVREUR
  // =========================================================

  private extraireRolesDepuisValeur(valeur: unknown): string[] {
    if (!valeur) {
      return [];
    }

    if (typeof valeur === 'string') {
      const texte = valeur.trim();
      if (!texte) {
        return [];
      }

      const partiesJwt = texte.split('.');
      if (partiesJwt.length === 3) {
        try {
          const base64 = partiesJwt[1].replace(/-/g, '+').replace(/_/g, '/');
          const payloadJson = decodeURIComponent(
            atob(base64)
              .split('')
              .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
              .join('')
          );
          return this.extraireRolesDepuisObjet(JSON.parse(payloadJson));
        } catch {
          // Ignore si ce n'est pas un JWT valide
        }
      }

      if (
        (texte.startsWith('{') && texte.endsWith('}')) ||
        (texte.startsWith('[') && texte.endsWith(']'))
      ) {
        try {
          return this.extraireRolesDepuisObjet(JSON.parse(texte));
        } catch {
          // Ignore si ce n'est pas du JSON valide
        }
      }

      return [texte];
    }

    return this.extraireRolesDepuisObjet(valeur);
  }

  private extraireRolesDepuisObjet(obj: any): string[] {
    if (!obj) {
      return [];
    }

    if (typeof obj === 'string') {
      return [obj];
    }

    if (Array.isArray(obj)) {
      return obj.flatMap(item => this.extraireRolesDepuisObjet(item));
    }

    if (typeof obj === 'object') {
      const candidats = [
        obj.role,
        obj.userRole,
        obj.roles,
        obj.authorities,
        obj.authority,
        obj.profil,
        obj.typeUtilisateur,
        obj.user?.role,
        obj.user?.roles,
        obj.utilisateur?.role,
        obj.utilisateur?.roles,
        obj.data?.role,
        obj.data?.roles,
        obj.data?.user?.role,
        obj.data?.user?.roles
      ];
      return candidats.flatMap(item => this.extraireRolesDepuisObjet(item));
    }

    return [];
  }

  private collecterRolesDepuisStorage(storage: Storage | null): string[] {
    if (!storage) {
      return [];
    }

    const roles: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const cle = storage.key(i);
      if (!cle) {
        continue;
      }
      roles.push(...this.extraireRolesDepuisValeur(storage.getItem(cle)));
    }
    return roles;
  }

  get estAgentLivraison(): boolean {
    const rolesCollectes: string[] = [
      ...this.collecterRolesDepuisStorage(
        typeof localStorage !== 'undefined' ? localStorage : null
      ),
      ...this.collecterRolesDepuisStorage(
        typeof sessionStorage !== 'undefined' ? sessionStorage : null
      )
    ];

    const rolesNormalises = rolesCollectes
      .map(r =>
        String(r || '')
          .replace(/^ROLE_/i, '')
          .trim()
          .toUpperCase()
      )
      .filter(Boolean);

    return rolesNormalises.some(
      r =>
        r === 'LIVREUR' ||
        r === 'AGENT_LIVRAISON' ||
        r === 'AGENT DE LIVRAISON' ||
        r.includes('LIVREUR') ||
        r.includes('LIVRAISON')
    );
  }

  actionEchantillonGrisee(
    mission: MissionLivraison,
    echantillon: EchantillonMission
  ): boolean {
    return this.actionEnCours || this.estAgentLivraison;
  }

  private verifierActionEchantillonAutorisee(): boolean {
    if (this.estAgentLivraison) {
      this.succes = '';
      this.erreur =
        'Action interdite : l’agent de livraison ne peut pas modifier le statut d’un échantillon par clic.';
      return false;
    }
    return true;
  }

  // =========================================================
  // INITIALISATION
  // =========================================================

  ngOnInit(): void {
    this.chargerMissions();
  }

  // =========================================================
  // CHARGEMENT DES MISSIONS
  // =========================================================

  chargerMissions(missionIdAActualiser?: string | null): void {

    this.chargement = true;
    this.erreur = '';

    this.service.getToutesLesMissions().subscribe({

      next: donnees => {

        this.missions = Array.isArray(donnees)
          ? donnees
          : [];

        this.chargement = false;

        console.log(
          '[MISSION] Missions chargées :',
          this.missions
        );

        // Actualiser les échantillons uniquement si
        // les détails de la mission concernée sont ouverts.

        if (this.missionEchantillonsId) {

          const missionExiste = this.missions.some(
            mission => mission.id === this.missionEchantillonsId
          );

          if (!missionExiste) {

            this.missionEchantillonsId = null;
            this.echantillons = [];
            this.chargementEchantillons = false;

            return;
          }

          if (
            !missionIdAActualiser ||
            missionIdAActualiser === this.missionEchantillonsId
          ) {

            this.rechargerEchantillons(
              this.missionEchantillonsId
            );
          }
        }
      },

      error: err => {

        console.error(
          '[MISSION] Erreur de chargement :',
          err
        );

        this.erreur = this.messageErreur(
          err,
          'Impossible de charger les missions de livraison.'
        );

        this.chargement = false;
      }
    });
  }

  // =========================================================
  // RECHERCHE ET FILTRES
  // =========================================================

  get missionsFiltrees(): MissionLivraison[] {

    const terme = this.recherche.trim().toLowerCase();

    return this.missions.filter(mission => {

      const correspondStatut =
        this.statutFiltre === 'TOUS' ||
        mission.statut === this.statutFiltre;

      const correspondRecherche =
        !terme ||

        (mission.reference ?? '').toLowerCase().includes(terme) ||

        (mission.id ?? '').toLowerCase().includes(terme) ||

        (mission.destination ?? '').toLowerCase().includes(terme) ||

        (mission.pointDepart ?? '').toLowerCase().includes(terme) ||

        this.nomAgent(mission).toLowerCase().includes(terme) ||

        (mission.echantillons ?? []).some(echantillon =>

          (echantillon.id ?? '').toLowerCase().includes(terme) ||

          this.getDemandeId(echantillon).toLowerCase().includes(terme) ||

          this.getDemandeReference(echantillon).toLowerCase().includes(terme)
        );

      return correspondStatut && correspondRecherche;
    });
  }

  reinitialiserFiltres(): void {
    this.recherche = '';
    this.statutFiltre = 'TOUS';
  }

  // =========================================================
  // STATISTIQUES
  // =========================================================

  get nombrePlanifiees(): number {
    return this.missions.filter(
      mission => mission.statut === 'PLANIFIEE'
    ).length;
  }

  get nombreEnCours(): number {
    return this.missions.filter(
      mission => mission.statut === 'EN_COURS'
    ).length;
  }

  get nombreTerminees(): number {
    return this.missions.filter(
      mission => mission.statut === 'TERMINEE'
    ).length;
  }

  get nombreAnnulees(): number {
    return this.missions.filter(
      mission => mission.statut === 'ANNULEE'
    ).length;
  }

  // =========================================================
  // AGENT DE LIVRAISON
  // =========================================================

  nomAgent(mission: MissionLivraison): string {

    const agent = mission.agentLivraison;

    if (!agent) {
      return 'Agent non renseigné';
    }

    const nomComplet =
      `${agent.prenom ?? ''} ${agent.nom ?? ''}`.trim();

    return nomComplet ||
      agent.id ||
      'Agent non renseigné';
  }

  // =========================================================
  // IDENTIFIANTS DES DEMANDES
  // =========================================================

  getDemandeId(echantillon: EchantillonMission): string {

    const demandeId =
      echantillon.demandeId ??
      echantillon.demande?.id;

    return demandeId?.trim() || '';
  }

  getDemandeReference(echantillon: EchantillonMission): string {

    const demandeReference =
      echantillon.demandeReference ??
      echantillon.demande?.reference;

    return demandeReference?.trim() || '';
  }

  // =========================================================
  // LIBELLÉS DES STATUTS DES MISSIONS
  // =========================================================

  libelleStatut(statut: StatutMissionLivraison): string {

    switch (statut) {

      case 'PLANIFIEE':
        return 'Planifiée';

      case 'EN_COURS':
        return 'En cours';

      case 'TERMINEE':
        return 'Terminée';

      case 'ANNULEE':
        return 'Annulée';

      default:
        return statut;
    }
  }

  // =========================================================
  // CLASSES CSS DES STATUTS DES MISSIONS
  // =========================================================

  classeStatut(statut: StatutMissionLivraison): string {

    switch (statut) {

      case 'PLANIFIEE':
        return 'badge-planifiee';

      case 'EN_COURS':
        return 'badge-en-cours';

      case 'TERMINEE':
        return 'badge-terminee';

      case 'ANNULEE':
        return 'badge-annulee';

      default:
        return '';
    }
  }

  // =========================================================
  // LIBELLÉS DES STATUTS DES ÉCHANTILLONS
  // =========================================================

  libelleStatutEchantillon(statut: string): string {

    switch (statut) {

      case 'EN_ATTENTE_PRELEVEMENT':
        return 'En attente de prélèvement';

      case 'PRELEVE':
        return 'Prélevé';

      case 'EN_TRANSIT':
        return 'En transit';

      case 'RECU_LABO':
        return 'Reçu au laboratoire';

      case 'CONFORME':
        return 'Conforme';

      case 'NON_CONFORME':
        return 'Non conforme';

      default:
        return statut || 'Non renseigné';
    }
  }

  // =========================================================
  // CLASSES CSS DES STATUTS DES ÉCHANTILLONS
  // =========================================================

  classeStatutEchantillon(statut: string): string {

    switch (statut) {

      case 'CONFORME':
      case 'RECU_LABO':
        return 'sample-status-success';

      case 'NON_CONFORME':
        return 'sample-status-danger';

      case 'EN_TRANSIT':
        return 'sample-status-transit';

      case 'PRELEVE':
        return 'sample-status-pending';

      case 'EN_ATTENTE_PRELEVEMENT':
      default:
        return 'sample-status-neutral';
    }
  }

  // =========================================================
  // FORMATAGE DES DATES
  // =========================================================

  formaterDate(date: string | null | undefined): string {

    if (!date) {
      return '—';
    }

    const valeur = new Date(date);

    if (Number.isNaN(valeur.getTime())) {
      return date;
    }

    return new Intl.DateTimeFormat('fr-MA', {
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(valeur);
  }

  // =========================================================
  // NORMALISATION DES ÉCHANTILLONS
  // =========================================================

  private normaliserEchantillons(
    donnees: EchantillonMission[] | null | undefined
  ): EchantillonMission[] {

    if (!Array.isArray(donnees)) {
      return [];
    }

    return donnees

      .filter(echantillon =>
        !!echantillon &&
        !!echantillon.id
      )

      .map(echantillon => ({

        ...echantillon,

        demandeId:
          echantillon.demandeId ??
          echantillon.demande?.id ??
          null,

        demandeReference:
          echantillon.demandeReference ??
          echantillon.demande?.reference ??
          null
      }));
  }

  // =========================================================
  // RÉCUPÉRATION DES ÉCHANTILLONS AVEC SOLUTION DE SECOURS
  // =========================================================

  private obtenirEchantillonsMission(
    missionId: string
  ): Observable<EchantillonMission[]> {

    return this.service

      .getEchantillonsDetailsParMission(missionId)

      .pipe(

        catchError(err => {

          console.warn(
            '[MISSION] Échec du chargement détaillé. ' +
            'Tentative avec la route standard.',
            err
          );

          return of([] as EchantillonMission[]);
        }),

        switchMap(donneesDetails => {

          const details = this.normaliserEchantillons(
            donneesDetails
          );

          if (details.length > 0) {

            console.log(
              '[MISSION] Échantillons récupérés par la route détaillée :',
              details
            );

            return of(details);
          }

          console.warn(
            '[MISSION] Aucun résultat détaillé. ' +
            'Utilisation de la route standard.'
          );

          return this.service

            .getEchantillonsParMission(missionId)

            .pipe(

              map(donnees => {

                const liste = this.normaliserEchantillons(
                  donnees
                );

                console.log(
                  '[MISSION] Échantillons récupérés par la route standard :',
                  liste
                );

                return liste;
              })
            );
        })
      );
  }

  // =========================================================
  // AFFICHER OU MASQUER LES ÉCHANTILLONS
  // =========================================================

  afficherEchantillons(mission: MissionLivraison): void {

    this.erreur = '';
    this.succes = '';

    if (this.missionEchantillonsId === mission.id) {

      this.missionEchantillonsId = null;
      this.echantillons = [];
      this.chargementEchantillons = false;

      return;
    }

    this.missionEchantillonsId = mission.id;
    this.echantillons = [];
    this.chargementEchantillons = true;

    this.chargerDetailsEchantillons(mission.id);
  }

  // =========================================================
  // CHARGER LES DÉTAILS DES ÉCHANTILLONS
  // =========================================================

  private chargerDetailsEchantillons(missionId: string): void {

    this.obtenirEchantillonsMission(missionId).subscribe({

      next: donnees => {

        if (this.missionEchantillonsId !== missionId) {
          return;
        }

        this.echantillons = donnees;
        this.chargementEchantillons = false;

        console.log(
          '[MISSION] Détails de la mission :',
          missionId,
          this.echantillons
        );

        if (this.echantillons.length === 0) {

          console.warn(
            '[MISSION] Aucun échantillon trouvé pour la mission :',
            missionId
          );
        }
      },

      error: err => {

        console.error(
          '[MISSION] Erreur de chargement des échantillons :',
          err
        );

        if (this.missionEchantillonsId !== missionId) {
          return;
        }

        this.echantillons = [];
        this.chargementEchantillons = false;

        this.erreur = this.messageErreur(
          err,
          'Impossible de charger les échantillons de cette mission.'
        );
      }
    });
  }

  // =========================================================
  // NOMBRE D'ÉCHANTILLONS NON REÇUS
  // =========================================================

  nombreEchantillonsNonRecus(mission: MissionLivraison): number {

    if (this.missionEchantillonsId !== mission.id) {
      return -1;
    }

    return this.echantillons.filter(
      echantillon => echantillon.statut !== 'RECU_LABO'
    ).length;
  }

  // =========================================================
  // VÉRIFIER SI TOUS LES ÉCHANTILLONS SONT REÇUS
  // =========================================================

  tousEchantillonsRecus(mission: MissionLivraison): boolean {

    return (

      this.missionEchantillonsId === mission.id &&

      !this.chargementEchantillons &&

      this.echantillons.length > 0 &&

      this.echantillons.every(
        echantillon => echantillon.statut === 'RECU_LABO'
      )
    );
  }

  // =========================================================
  // VÉRIFICATION AVANT TERMINAISON
  // =========================================================

  verifierAvantTerminer(mission: MissionLivraison): void {

    this.erreur = '';
    this.succes = '';

    if (
      mission.statut !== 'EN_COURS' ||
      this.actionEnCours
    ) {
      return;
    }

    if (this.chargementEchantillons) {

      this.erreur =
        'Le chargement des échantillons est déjà en cours.';

      return;
    }

    this.chargementEchantillons = true;

    this.obtenirEchantillonsMission(mission.id).subscribe({

      next: donnees => {

        this.echantillons = donnees;
        this.missionEchantillonsId = mission.id;
        this.chargementEchantillons = false;

        if (this.echantillons.length === 0) {

          this.erreur =
            'Cette mission ne contient aucun échantillon. ' +
            'Vérifie les échantillons associés.';

          return;
        }

        const nonRecus = this.echantillons.filter(
          echantillon => echantillon.statut !== 'RECU_LABO'
        );

        if (nonRecus.length > 0) {

          this.erreur =
            'Impossible de terminer la mission. Échantillons non reçus : ' +

            nonRecus

              .map(
                echantillon =>
                  `${echantillon.id} (${this.libelleStatutEchantillon(echantillon.statut)})`
              )

              .join(', ') +

            '.';

          return;
        }

        this.terminer(mission);
      },

      error: err => {

        console.error(
          '[MISSION] Erreur de vérification avant terminaison :',
          err
        );

        this.chargementEchantillons = false;

        this.erreur = this.messageErreur(
          err,
          'Impossible de vérifier les échantillons de cette mission.'
        );
      }
    });
  }

  // =========================================================
  // DÉMARRER UNE MISSION
  // =========================================================

  demarrer(mission: MissionLivraison): void {

    if (
      mission.statut !== 'PLANIFIEE' ||
      this.actionEnCours
    ) {
      return;
    }

    if (!confirm(`Démarrer la mission ${mission.reference} ?`)) {
      return;
    }

    this.executerAction(
      () => this.service.demarrerMission(mission.id),
      'Mission démarrée avec succès.',
      mission.id
    );
  }

  // =========================================================
  // PRISE EN CHARGE D'UN ÉCHANTILLON
  // =========================================================

  prendreEnCharge(
    mission: MissionLivraison,
    echantillon: EchantillonMission
  ): void {

    if (!this.verifierActionEchantillonAutorisee()) {
      return;
    }

    if (
      mission.statut !== 'EN_COURS' ||
      this.actionEnCours
    ) {
      return;
    }

    if (
      echantillon.statut !== 'PRELEVE' &&
      echantillon.statut !== 'CONFORME'
    ) {

      this.erreur =
        'Seul un échantillon prélevé ou conforme peut être pris en charge.';

      return;
    }

    if (
      !confirm(
        `Prendre en charge l’échantillon ${echantillon.id} ?`
      )
    ) {
      return;
    }

    this.executerAction(

      () => this.service.prendreEnChargeEchantillon(
        mission.id,
        echantillon.id
      ),

      'Échantillon pris en charge avec succès.',

      mission.id
    );
  }

  // =========================================================
  // CONFIRMER LA LIVRAISON D'UN ÉCHANTILLON
  // =========================================================

  livrer(
    mission: MissionLivraison,
    echantillon: EchantillonMission
  ): void {

    if (!this.verifierActionEchantillonAutorisee()) {
      return;
    }

    if (
      mission.statut !== 'EN_COURS' ||
      this.actionEnCours
    ) {
      return;
    }

    if (echantillon.statut !== 'EN_TRANSIT') {

      this.erreur =
        'Seul un échantillon en transit peut être livré.';

      return;
    }

    if (
      !confirm(
        `Confirmer la réception au laboratoire de l’échantillon ${echantillon.id} ?`
      )
    ) {
      return;
    }

    this.executerAction(

      () => this.service.livrerEchantillon(
        mission.id,
        echantillon.id
      ),

      'Livraison de l’échantillon confirmée.',

      mission.id,

      'Confirmation de livraison (EN_TRANSIT -> RECU_LABO)'
    );
  }

  // =========================================================
  // TERMINER UNE MISSION
  // =========================================================

  terminer(mission: MissionLivraison): void {

    if (
      mission.statut !== 'EN_COURS' ||
      this.actionEnCours
    ) {
      return;
    }

    if (!confirm(`Terminer la mission ${mission.reference} ?`)) {
      return;
    }

    this.executerAction(
      () => this.service.terminerMission(mission.id),
      'Mission terminée avec succès.',
      mission.id
    );
  }

  // =========================================================
  // ANNULER UNE MISSION
  // =========================================================

  annuler(mission: MissionLivraison): void {

    if (
      this.actionEnCours ||
      mission.statut === 'TERMINEE' ||
      mission.statut === 'ANNULEE'
    ) {
      return;
    }

    if (!confirm(`Annuler la mission ${mission.reference} ?`)) {
      return;
    }

    this.executerAction(
      () => this.service.annulerMission(mission.id),
      'Mission annulée avec succès.',
      mission.id
    );
  }

  // =========================================================
  // SUPPRIMER UNE MISSION
  // =========================================================

  supprimer(mission: MissionLivraison): void {

    if (this.actionEnCours) {
      return;
    }

    if (
      !confirm(
        `Supprimer définitivement la mission ${mission.reference} ?`
      )
    ) {
      return;
    }

    this.executerAction(
      () => this.service.supprimerMission(mission.id),
      'Mission supprimée avec succès.',
      mission.id
    );
  }

  // =========================================================
  // EXÉCUTION DES ACTIONS ET ACTUALISATION
  // =========================================================

  private executerAction(
    action: () => Observable<unknown>,
    messageSucces: string,
    missionId: string | null = this.missionEchantillonsId,
    contexteAction?: string
  ): void {

    this.erreur = '';
    this.succes = '';
    this.actionEnCours = true;

    action().subscribe({

      next: reponse => {

        console.log(
          '[MISSION] Action exécutée avec succès :',
          reponse
        );

        this.actionEnCours = false;
        this.succes = messageSucces;

        // Un seul rechargement.
        // chargerMissions() actualise aussi les échantillons
        // si les détails de cette mission sont ouverts.

        this.chargerMissions(missionId);
      },

      error: err => {

        console.error(
          '[MISSION] Erreur lors de l’action :',
          err
        );

        this.actionEnCours = false;

        this.erreur = this.messageErreur(
          err,
          'L’opération a échoué.',
          contexteAction
        );
      }
    });
  }

  // =========================================================
  // RECHARGER LES ÉCHANTILLONS D'UNE MISSION
  // =========================================================

  private rechargerEchantillons(missionId: string): void {

    this.chargementEchantillons = true;

    this.obtenirEchantillonsMission(missionId).subscribe({

      next: donnees => {

        if (this.missionEchantillonsId !== missionId) {
          return;
        }

        this.echantillons = donnees;
        this.chargementEchantillons = false;

        console.log(
          '[MISSION] Échantillons actualisés :',
          this.echantillons
        );
      },

      error: err => {

        console.error(
          '[MISSION] Erreur de rechargement des échantillons :',
          err
        );

        if (this.missionEchantillonsId !== missionId) {
          return;
        }

        this.chargementEchantillons = false;

        this.erreur = this.messageErreur(
          err,
          'Impossible d’actualiser les échantillons.'
        );
      }
    });
  }

  // =========================================================
  // GESTION DES MESSAGES D'ERREUR HTTP
  // =========================================================

  private messageErreur(
    err: any,
    messageDefaut: string,
    contexteAction?: string
  ): string {

    const messageBackend =

      typeof err?.error === 'string'

        ? err.error

        : err?.error?.message ??
          err?.error?.detail ??
          err?.message;

    if (err?.status === 0) {

      return 'Serveur inaccessible. Vérifie que Spring Boot est démarré.';
    }

    if (err?.status === 400) {

      return messageBackend ??
        'Requête invalide. Vérifie le statut de la mission et de ses échantillons.';
    }

    if (err?.status === 401) {

      return 'Authentification requise. Connecte-toi de nouveau.';
    }

    if (err?.status === 403) {

      const detailContexte = contexteAction
        ? ` (${contexteAction})`
        : '';

      return `Accès refusé${detailContexte} : tu ne disposes pas des autorisations nécessaires.`;
    }

    if (err?.status === 404) {

      return 'Ressource introuvable : vérifie la route de l’API et l’identifiant.';
    }

    if (err?.status === 409) {

      return messageBackend ??
        'Cette opération entre en conflit avec les données existantes.';
    }

    if (err?.status >= 500) {

      return messageBackend ??
        'Erreur interne du serveur Spring Boot. Consulte la console du backend.';
    }

    return messageBackend ?? messageDefaut;
  }
}