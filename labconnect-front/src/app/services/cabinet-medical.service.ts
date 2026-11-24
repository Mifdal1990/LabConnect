
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { getApiBaseUrl } from '../config/api.config';

export interface PersonnelDetail {
  id?: string;
  nom?: string;
  prenom?: string;
  matricule?: string;
  numeroLicence?: string;
  specialite?: string;
}

export interface CabinetMedical {
  id: string;
  nom: string;
  adresse: string;
  ville: string;
  telephone: string;
  localisation?: string | null;

  // Coordonnées GPS
  latitude?: number | null;
  longitude?: number | null;
}

export type CabinetMedicalForm = Omit<CabinetMedical, 'id'>;

export interface CabinetMedicalDetails extends CabinetMedical {
  medecins: PersonnelDetail[];
  infirmiers: PersonnelDetail[];
}

@Injectable({
  providedIn: 'root'
})
export class CabinetMedicalService {

  private readonly apiUrl = `${getApiBaseUrl()}/cabinets-medicaux`;

  constructor(private http: HttpClient) {}

  // =====================================================
  // RÉCUPÉRER TOUS LES CABINETS
  // =====================================================

  obtenirTous(): Observable<CabinetMedical[]> {
    return this.http.get<CabinetMedical[]>(
      this.apiUrl,
      { withCredentials: true }
    );
  }

  // =====================================================
  // RÉCUPÉRER UN CABINET PAR IDENTIFIANT
  // =====================================================

  obtenirParId(id: string): Observable<CabinetMedical> {
    return this.http.get<CabinetMedical>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  // =====================================================
  // RÉCUPÉRER LES DÉTAILS DU CABINET
  // =====================================================

  obtenirDetails(id: string): Observable<CabinetMedicalDetails> {
    return this.http.get<CabinetMedicalDetails>(
      `${this.apiUrl}/${encodeURIComponent(id)}/details`,
      { withCredentials: true }
    );
  }

  // =====================================================
  // CRÉER UN CABINET MÉDICAL
  // =====================================================

  creer(donnees: CabinetMedicalForm): Observable<CabinetMedical> {
    return this.http.post<CabinetMedical>(
      this.apiUrl,
      donnees,
      { withCredentials: true }
    );
  }

  // =====================================================
  // MODIFIER UN CABINET MÉDICAL
  // =====================================================

  modifier(
    id: string,
    donnees: CabinetMedicalForm
  ): Observable<CabinetMedical> {
    return this.http.put<CabinetMedical>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      donnees,
      { withCredentials: true }
    );
  }

  // =====================================================
  // SUPPRIMER UN CABINET MÉDICAL
  // =====================================================

  supprimer(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }
}
