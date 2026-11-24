
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { getApiBaseUrl } from '../config/api.config';

export interface CabinetMedical {
  id?: string;
  nom?: string;
  adresse?: string;
  ville?: string;
  telephone?: string;
  email?: string;
  [key: string]: unknown;
}

export interface Medecin {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  motDePasseHash: string;
  actif: boolean;
  role: string;
  numeroLicence: string;
  specialite: string;
  cabinetMedical: CabinetMedical | null;
}

export type NouveauMedecin = Omit<Medecin, 'id'> & {
  id?: string;
};

@Injectable({
  providedIn: 'root'
})
export class MedecinService {

  private readonly apiUrl = `${getApiBaseUrl()}/medecins`;

  constructor(private http: HttpClient) {}

  // Récupérer tous les médecins
  getMedecins(): Observable<Medecin[]> {
    return this.http.get<Medecin[]>(
      this.apiUrl,
      { withCredentials: true }
    );
  }

  // Récupérer un médecin par son identifiant
  getMedecin(id: string): Observable<Medecin> {
    return this.http.get<Medecin>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  // Ajouter un médecin
  ajouterMedecin(medecin: NouveauMedecin): Observable<Medecin> {
    const { id, ...donnees } = medecin;

    return this.http.post<Medecin>(
      this.apiUrl,
      donnees,
      { withCredentials: true }
    );
  }

  // Modifier un médecin
  modifierMedecin(
    id: string,
    medecin: Medecin
  ): Observable<Medecin> {
    return this.http.put<Medecin>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      medecin,
      { withCredentials: true }
    );
  }

  // Activer un médecin
  activerMedecin(id: string): Observable<Medecin> {
    return this.http.put<Medecin>(
      `${this.apiUrl}/${encodeURIComponent(id)}/activer`,
      {},
      { withCredentials: true }
    );
  }

  // Désactiver un médecin
  desactiverMedecin(id: string): Observable<Medecin> {
    return this.http.put<Medecin>(
      `${this.apiUrl}/${encodeURIComponent(id)}/desactiver`,
      {},
      { withCredentials: true }
    );
  }

  // Supprimer un médecin
  supprimerMedecin(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }
}
