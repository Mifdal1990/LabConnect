
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { getApiBaseUrl } from '../config/api.config';

// =====================================================
// INTERFACES
// =====================================================

export interface DemandeReference {
  id: string;
  reference?: string;
}

export interface TypeTestReference {
  id: string;
  code?: string;
  nom?: string;
  libelle?: string;
  intitule?: string;
}

export interface ResultatAnalyse {
  id: string;
  demande?: DemandeReference | null;
  typeTest?: TypeTestReference | null;
  rapport?: { id: string } | string | null;
  dateResultat?: string | null;
  valeur?: string | number | null;
  unite?: string | null;
  valeurReferenceMin?: number | null;
  valeurReferenceMax?: number | null;
  interpretation?: string | null;
  commentaire?: string | null;
  anormal?: boolean | null;
}

export interface RapportAnalyse {
  id: string;
  demande?: DemandeReference | null;
  dateCreation?: string | null;
  statut?: string | null;
  conclusion?: string | null;
  commentaire?: string | null;
  resultats?: ResultatAnalyse[];
}

export type RapportAnalysePayload = Omit<
  Partial<RapportAnalyse>,
  'id' | 'demande'
> & {
  id?: string;
  demande: { id: string };
};

// =====================================================
// SERVICE
// =====================================================

@Injectable({
  providedIn: 'root'
})
export class RapportAnalyseService {

  private readonly http = inject(HttpClient);

  // URL dynamique selon le poste utilisé
  // Local : https://localhost:8084/api
  // Réseau : https://192.168.100.45:8084/api
  private readonly apiBaseUrl = getApiBaseUrl();

  private readonly apiUrl =
    `${this.apiBaseUrl}/rapports`;

  private readonly resultatsUrl =
    `${this.apiBaseUrl}/resultats`;

  private readonly options = {
    withCredentials: true
  };

  // =====================================================
  // RAPPORTS
  // =====================================================

  // Récupérer tous les rapports
  getTousLesRapports(): Observable<RapportAnalyse[]> {
    return this.http.get<RapportAnalyse[]>(
      this.apiUrl,
      this.options
    );
  }

  // Récupérer un rapport par son identifiant
  getRapportParId(
    id: string
  ): Observable<RapportAnalyse> {
    return this.http.get<RapportAnalyse>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      this.options
    );
  }

  // Récupérer un rapport par demande
  getRapportParDemande(
    demandeId: string
  ): Observable<RapportAnalyse> {
    return this.http.get<RapportAnalyse>(
      `${this.apiUrl}/demande/${encodeURIComponent(demandeId)}`,
      this.options
    );
  }

  // Créer un rapport
  creerRapport(
    rapport: RapportAnalysePayload
  ): Observable<RapportAnalyse> {
    return this.http.post<RapportAnalyse>(
      this.apiUrl,
      rapport,
      this.options
    );
  }

  // Modifier un rapport
  modifierRapport(
    id: string,
    rapport: Partial<Omit<RapportAnalyse, 'id'>>
  ): Observable<RapportAnalyse> {
    return this.http.put<RapportAnalyse>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      rapport,
      this.options
    );
  }

  /**
   * Change le statut du rapport.
   * Exemple : BROUILLON -> EN_COURS
   */
  changerStatut(
    id: string,
    statut: string
  ): Observable<RapportAnalyse> {
    return this.http.patch<RapportAnalyse>(
      `${this.apiUrl}/${encodeURIComponent(id)}/statut`,
      { statut },
      this.options
    );
  }

  /**
   * Valide un rapport en utilisant la route /statut.
   * La transition TERMINE -> VALIDE doit être autorisée
   * par le backend et la conclusion doit être renseignée.
   */
  validerRapport(
    id: string
  ): Observable<RapportAnalyse> {
    return this.changerStatut(id, 'VALIDE');
  }

  /**
   * Archive un rapport en utilisant la route /statut.
   * La transition VALIDE -> ARCHIVE doit être autorisée
   * par le backend.
   */
  archiverRapport(
    id: string
  ): Observable<RapportAnalyse> {
    return this.changerStatut(id, 'ARCHIVE');
  }

  // Supprimer un rapport
  supprimerRapport(
    id: string
  ): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      this.options
    );
  }

  // =====================================================
  // RÉSULTATS D'ANALYSE
  // =====================================================

  // Récupérer tous les résultats
  getTousLesResultats(): Observable<ResultatAnalyse[]> {
    return this.http.get<ResultatAnalyse[]>(
      this.resultatsUrl,
      this.options
    );
  }

  // Récupérer un résultat par son identifiant
  getResultatParId(
    resultatId: string
  ): Observable<ResultatAnalyse> {
    return this.http.get<ResultatAnalyse>(
      `${this.resultatsUrl}/${encodeURIComponent(resultatId)}`,
      this.options
    );
  }

  // Récupérer les résultats d'une demande
  getResultatsParDemande(
    demandeId: string
  ): Observable<ResultatAnalyse[]> {
    return this.http.get<ResultatAnalyse[]>(
      `${this.resultatsUrl}/demande/${encodeURIComponent(demandeId)}`,
      this.options
    );
  }

  // Récupérer les résultats d'un rapport
  getResultatsParRapport(
    rapportId: string
  ): Observable<ResultatAnalyse[]> {
    return this.http.get<ResultatAnalyse[]>(
      `${this.resultatsUrl}/rapport/${encodeURIComponent(rapportId)}`,
      this.options
    );
  }

  // Associer un résultat à un rapport
  associerResultatAuRapport(
    resultatId: string,
    rapportId: string
  ): Observable<ResultatAnalyse> {
    return this.http.put<ResultatAnalyse>(
      `${this.resultatsUrl}/${encodeURIComponent(resultatId)}/rapport/${encodeURIComponent(rapportId)}`,
      null,
      this.options
    );
  }
}
