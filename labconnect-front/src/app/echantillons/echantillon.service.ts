
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { getApiBaseUrl } from '../config/api.config';

// ============================================================
// STATUTS DES ÉCHANTILLONS
// ============================================================

export type StatutEchantillon =
  | 'EN_ATTENTE_PRELEVEMENT'
  | 'PRELEVE'
  | 'EN_TRANSIT'
  | 'RECU_LABO'
  | 'CONFORME'
  | 'NON_CONFORME';

// ============================================================
// INTERFACE ÉCHANTILLON
// ============================================================

export interface Echantillon {
  id: string;
  codeBarreQR: string;

  datePrelevement?: string | null;
  datePriseEnCharge?: string | null;
  dateLivraison?: string | null;

  statut: StatutEchantillon;

  demande?: {
    id: string;
    reference?: string;
  };
}

// ============================================================
// INTERFACE DEMANDE D'ANALYSE
// ============================================================

export interface DemandeAnalyseEchantillon {
  id: string;
  reference?: string;
  statut?: string;

  patient?: {
    id?: string;
    nom?: string;
    prenom?: string;
  };

  medecin?: {
    id?: string;
    nom?: string;
    prenom?: string;
    cabinetMedical?: {
      id?: string;
      nom?: string;
    };
  };
}

// ============================================================
// SERVICE ÉCHANTILLONS
// ============================================================

@Injectable({
  providedIn: 'root'
})
export class EchantillonService {

  private readonly apiUrl = `${getApiBaseUrl()}/echantillons`;

  constructor(private http: HttpClient) {}

  // ==========================================================
  // RÉCUPÉRER TOUS LES ÉCHANTILLONS
  // ==========================================================

  obtenirTous(): Observable<Echantillon[]> {
    return this.http.get<Echantillon[]>(
      this.apiUrl,
      { withCredentials: true }
    );
  }

  // ==========================================================
  // RÉCUPÉRER UN ÉCHANTILLON PAR ID
  // ==========================================================

  obtenirParId(id: string): Observable<Echantillon> {
    return this.http.get<Echantillon>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  // ==========================================================
  // RÉCUPÉRER LES ÉCHANTILLONS D'UNE DEMANDE
  // ==========================================================

  obtenirParDemande(demandeId: string): Observable<Echantillon[]> {
    return this.http.get<Echantillon[]>(
      `${this.apiUrl}/demande/${encodeURIComponent(demandeId)}`,
      { withCredentials: true }
    );
  }

  // ==========================================================
  // CRÉER UN ÉCHANTILLON
  // ==========================================================

  creer(demandeId: string): Observable<Echantillon> {
    const corps = {
      demande: {
        id: demandeId
      }
    };

    return this.http.post<Echantillon>(
      this.apiUrl,
      corps,
      { withCredentials: true }
    );
  }

  // ==========================================================
  // MODIFIER LE STATUT
  // ==========================================================

  changerStatut(
    id: string,
    statut: StatutEchantillon
  ): Observable<Echantillon> {

    const params = new HttpParams().set('statut', statut);

    return this.http.put<Echantillon>(
      `${this.apiUrl}/${encodeURIComponent(id)}/statut`,
      null,
      {
        params,
        withCredentials: true
      }
    );
  }

  // ==========================================================
  // CONFIRMER LA LIVRAISON
  // ==========================================================

  livrer(id: string): Observable<Echantillon> {
    return this.http.put<Echantillon>(
      `${this.apiUrl}/${encodeURIComponent(id)}/livrer`,
      null,
      { withCredentials: true }
    );
  }

  // ==========================================================
  // VALIDER LA CONFORMITÉ
  // ==========================================================

  validerConformite(id: string): Observable<Echantillon> {
    return this.http.put<Echantillon>(
      `${this.apiUrl}/${encodeURIComponent(id)}/conforme`,
      null,
      { withCredentials: true }
    );
  }

  // ==========================================================
  // DÉCLARER UN ÉCHANTILLON NON CONFORME
  // ==========================================================

  declarerNonConforme(id: string): Observable<Echantillon> {
    return this.http.put<Echantillon>(
      `${this.apiUrl}/${encodeURIComponent(id)}/non-conforme`,
      null,
      { withCredentials: true }
    );
  }

  // ==========================================================
  // DEMANDES ACCESSIBLES POUR LA CRÉATION D'UN ÉCHANTILLON
  // ==========================================================

  obtenirDemandesPourCreation(): Observable<DemandeAnalyseEchantillon[]> {
    return this.http.get<DemandeAnalyseEchantillon[]>(
      `${this.apiUrl}/demandes-pour-creation`,
      { withCredentials: true }
    );
  }
}
