import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { getApiBaseUrl } from '../config/api.config';

export interface CabinetMedicalRef {
  id: string;
  nom?: string;
}

export interface Patient {
  id: string;
  nom: string;
  prenom: string;
  cin?: string;
  dateNaissance: string;
  genre: string;
  numSecuriteSociale: string;
  mutuelle?: string;
  telephone: string;
  email?: string;
  adresse?: string;
  ville?: string;
  poids?: number | null;
  taille?: number | null;
  groupeSanguin?: string;
  allergies?: string;
  cabinetMedical?: CabinetMedicalRef | null;
  cabinetsMedicaux?: CabinetMedicalRef[];
}

@Injectable({
  providedIn: 'root'
})
export class PatientService {

  /**
   * Détection automatique de l'adresse du serveur.
   * - PC local       : https://localhost:8084/api/patients
   * - Smartphone/LAN : https://192.168.100.45:8084/api/patients
   */
  private readonly apiUrl = `${getApiBaseUrl()}/patients`;

  constructor(private readonly http: HttpClient) {}

  // ================================
  // AFFICHER TOUS LES PATIENTS (optionnellement filtrés par cabinetId)
  // GET
  // ================================
  getPatients(cabinetId?: string): Observable<Patient[]> {
    const url =
      cabinetId && cabinetId.trim() !== ''
        ? `${this.apiUrl}?cabinetId=${encodeURIComponent(cabinetId.trim())}`
        : this.apiUrl;

    return this.http.get<Patient[]>(url, {
      withCredentials: true
    });
  }

  // ================================
  // AFFICHER UN PATIENT PAR ID
  // GET
  // ================================
  getPatient(id: string): Observable<Patient> {
    return this.http.get<Patient>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  // ================================
  // AJOUTER OU RATTACHER UN PATIENT À UN CABINET
  // POST (ID généré automatiquement côté serveur si nouveau patient)
  // ================================
  ajouterPatient(patient: Partial<Patient>): Observable<Patient> {
    const { id, ...payload } = patient;

    return this.http.post<Patient>(
      this.apiUrl,
      payload,
      { withCredentials: true }
    );
  }

  // ================================
  // MODIFIER UN PATIENT
  // PUT
  // ================================
  modifierPatient(
    id: string,
    patient: Partial<Patient>
  ): Observable<Patient> {
    return this.http.put<Patient>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { ...patient, id },
      { withCredentials: true }
    );
  }

  // ================================
  // SUPPRIMER UN PATIENT
  // DELETE
  // ================================
  supprimerPatient(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }
}