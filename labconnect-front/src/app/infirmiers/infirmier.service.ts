
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { getApiBaseUrl } from '../config/api.config';

export interface CabinetMedical {
  id: string;
  nom: string;
  adresse?: string;
  ville?: string;
  telephone?: string;
}

export interface Infirmier {
  id: string;
  nom: string;
  prenom: string;
  email?: string;
  telephone?: string;
  motDePasseHash?: string;
  actif: boolean;
  role?: string;
  matricule: string;
  cabinetMedical?: CabinetMedical | null;
}

export type NouveauInfirmier = Omit<Infirmier, 'id'> & {
  id?: string;
};

@Injectable({
  providedIn: 'root'
})
export class InfirmierService {

  private readonly apiUrl = `${getApiBaseUrl()}/infirmiers`;

  constructor(private readonly http: HttpClient) {}

  // Récupérer tous les infirmiers
  getInfirmiers(): Observable<Infirmier[]> {
    return this.http.get<Infirmier[]>(this.apiUrl, {
      withCredentials: true
    });
  }

  // Récupérer un infirmier par son identifiant
  getInfirmier(id: string): Observable<Infirmier> {
    return this.http.get<Infirmier>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  // Ajouter un infirmier
  ajouterInfirmier(donnees: NouveauInfirmier): Observable<Infirmier> {
    const { id, ...payload } = donnees;

    return this.http.post<Infirmier>(this.apiUrl, payload, {
      withCredentials: true
    });
  }

  // Modifier un infirmier
  modifierInfirmier(
    id: string,
    infirmier: Infirmier
  ): Observable<Infirmier> {
    return this.http.put<Infirmier>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { ...infirmier, id },
      { withCredentials: true }
    );
  }

  // Supprimer un infirmier
  supprimerInfirmier(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  // Activer un infirmier
  activerInfirmier(id: string): Observable<Infirmier> {
    return this.http.patch<Infirmier>(
      `${this.apiUrl}/${encodeURIComponent(id)}/activer`,
      {},
      { withCredentials: true }
    );
  }

  // Désactiver un infirmier
  desactiverInfirmier(id: string): Observable<Infirmier> {
    return this.http.patch<Infirmier>(
      `${this.apiUrl}/${encodeURIComponent(id)}/desactiver`,
      {},
      { withCredentials: true }
    );
  }
}
