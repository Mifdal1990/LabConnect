
import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { getApiBaseUrl } from '../config/api.config';

export type RoleUtilisateur =
  | 'ADMIN'
  | 'MEDECIN'
  | 'INFIRMIER'
  | 'PERSONNEL_LABORATOIRE'
  | 'AGENT_LIVRAISON'
  | 'PATIENT';

export interface AuthResponse {
  id: string;
  role: RoleUtilisateur | string;
  message?: string;
  nom?: string;
  prenom?: string;
  email?: string;
  telephone?: string;
  actif?: boolean;
  utilisateur?: AuthResponse;
  [key: string]: unknown;
}

export interface LoginRequest {
  id: string;
  motDePasse: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly storageKey = 'labconnect_user';

  // URL API centralisée
  // Local : https://localhost:8084/api
  // Réseau : https://192.168.100.45:8084/api
  private readonly apiUrl = `${getApiBaseUrl()}/auth`;

  // ==========================================
  // AUTORISATIONS DES RÔLES
  // ==========================================

  private readonly droits: Record<string, string[]> = {

    ADMIN: [
      'medecins',
      'agents-livraison',
      'personnel-laboratoire',
      'laboratoires',
      'cabinets-medicaux',
      'types-tests'
    ],

    MEDECIN: [
      'patients',
      'infirmiers',
      'demandes-analyse',
      'medecin-rapports'
    ],

    INFIRMIER: [
      'patients',
      'echantillons'
    ],

    PERSONNEL_LABORATOIRE: [
      'missions-livraison',
      'rapports-analyse',
      'resultats-analyse'
    ],

    AGENT_LIVRAISON: [
      'missions-livraison',
      'missions-livraison/nouvelle',
      'missions-livraison/carte'
    ],

    PATIENT: [
      'resultats-analyse'
    ]
  };

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  // ==========================================
  // NAVIGATEUR
  // ==========================================

  private estDansNavigateur(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  // ==========================================
  // NORMALISATION DU RÔLE
  // ==========================================

  private normaliserRole(role: unknown): string {

    if (Array.isArray(role)) {
      role = role[0];
    }

    if (role && typeof role === 'object') {
      const objet = role as Record<string, unknown>;

      role =
        objet['authority'] ??
        objet['name'] ??
        objet['role'] ??
        objet['code'] ??
        objet['libelle'] ??
        '';
    }

    const valeur = String(role ?? '')
      .trim()
      .toUpperCase()
      .replace(/^ROLE_/, '')
      .replace(/[\s-]+/g, '_');

    // Compatibilité avec les anciennes valeurs du backend
    const correspondances: Record<string, string> = {
      'PERSONNEL_LABO': 'PERSONNEL_LABORATOIRE',
      'PERSONNEL_LABORATOIRE': 'PERSONNEL_LABORATOIRE'
    };

    return correspondances[valeur] ?? valeur;
  }

  // ==========================================
  // NORMALISATION DES ROUTES
  // ==========================================

  private normaliserRoute(route: string): string {

    return String(route ?? '')
      .split('?')[0]
      .split('#')[0]
      .replace(/^\/+|\/+$/g, '')
      .toLowerCase();
  }

  // ==========================================
  // CONNEXION
  // ==========================================

  login(
    id: string,
    motDePasse: string
  ): Observable<AuthResponse> {

    const donnees: LoginRequest = {
      id: id.trim(),
      motDePasse
    };

    return this.http.post<AuthResponse>(
      `${this.apiUrl}/login`,
      donnees,
      { withCredentials: true }
    ).pipe(

      map(reponse => {

        const utilisateur =
          reponse?.utilisateur ?? reponse;

        const identifiant = String(
          utilisateur?.id ?? ''
        ).trim();

        const role = this.normaliserRole(
          utilisateur?.role
        );

        if (!identifiant || !role) {
          throw new Error(
            'La réponse du serveur ne contient pas un identifiant et un rôle valides.'
          );
        }

        if (!this.droits[role]) {
          console.error(
            'Rôle non configuré :',
            role,
            'Réponse serveur :',
            reponse
          );

          throw new Error(
            `Le rôle ${role} ne possède pas d'accès configuré.`
          );
        }

        return {
          ...utilisateur,
          id: identifiant,
          role
        } as AuthResponse;
      }),

      tap(utilisateur => {

        if (this.estDansNavigateur()) {

          sessionStorage.setItem(
            this.storageKey,
            JSON.stringify(utilisateur)
          );
        }
      })
    );
  }

  // ==========================================
  // UTILISATEUR CONNECTÉ
  // ==========================================

  getCurrentUser(): AuthResponse | null {

    if (!this.estDansNavigateur()) {
      return null;
    }

    try {

      const donnees = sessionStorage.getItem(
        this.storageKey
      );

      if (!donnees) {
        return null;
      }

      const utilisateur = JSON.parse(
        donnees
      ) as AuthResponse;

      const id = String(
        utilisateur?.id ?? ''
      ).trim();

      const role = this.normaliserRole(
        utilisateur?.role
      );

      if (!id || !role) {
        return null;
      }

      return {
        ...utilisateur,
        id,
        role
      };

    } catch (erreur) {

      console.error(
        'Erreur de lecture de la session :',
        erreur
      );

      return null;
    }
  }

  // ==========================================
  // VÉRIFICATION CONNEXION
  // ==========================================

  isLoggedIn(): boolean {
    return this.getCurrentUser() !== null;
  }

  // ==========================================
  // VÉRIFICATION DU RÔLE
  // ==========================================

  hasRole(roles: string[]): boolean {

    const utilisateur = this.getCurrentUser();

    if (!utilisateur) {
      return false;
    }

    const roleActuel = this.normaliserRole(
      utilisateur.role
    );

    return roles.some(
      role => this.normaliserRole(role) === roleActuel
    );
  }

  // ==========================================
  // MODULES AUTORISÉS
  // ==========================================

  getModulesAutorises(): string[] {

    const utilisateur = this.getCurrentUser();

    if (!utilisateur) {
      return [];
    }

    const role = this.normaliserRole(
      utilisateur.role
    );

    return [...(this.droits[role] ?? [])];
  }

  // ==========================================
  // ACCÈS AUX MODULES
  // ==========================================

  peutAccederAuModule(route: string): boolean {

    const utilisateur = this.getCurrentUser();

    if (!utilisateur) {
      return false;
    }

    const chemin = this.normaliserRoute(route);

    const role = this.normaliserRole(
      utilisateur.role
    );

    if (chemin === 'accueil') {
      return true;
    }

    const autorisations = this.droits[role] ?? [];

    // CORRECTION : correspondance exacte uniquement
    return autorisations.some(module => {

      const droit = this.normaliserRoute(module);

      return chemin === droit;
    });
  }

  // ==========================================
  // REDIRECTION APRÈS CONNEXION
  // ==========================================

  getRouteApresConnexion(role: string): string {

    const roleNormalise = this.normaliserRole(role);

    const routes: Record<string, string> = {

      ADMIN: '/accueil',

      MEDECIN: '/demandes-analyse',

      INFIRMIER: '/echantillons',

      PERSONNEL_LABORATOIRE: '/rapports-analyse',

      AGENT_LIVRAISON: '/missions-livraison',

      PATIENT: '/resultats-analyse'
    };

    return routes[roleNormalise] ?? '/login';
  }

  // ==========================================
  // DÉCONNEXION
  // ==========================================

  logout(): void {
    this.nettoyerSession();
  }

  // ==========================================
  // NETTOYAGE SESSION
  // ==========================================

  nettoyerSession(): void {

    if (this.estDansNavigateur()) {
      sessionStorage.removeItem(this.storageKey);
    }
  }
}
