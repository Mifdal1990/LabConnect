import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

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
}

@Injectable({
  providedIn: 'root'
})
export class PatientService {

  private readonly apiUrl =
    `${window.location.protocol}//${window.location.hostname}:8084/api/patients`;

  constructor(private readonly http: HttpClient) {}

  // ================================
  // AFFICHER TOUS LES PATIENTS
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
  // AFFICHER UN PATIENT
  // GET
  // ================================

  getPatient(id: string): Observable<Patient> {
    return this.http.get<Patient>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  // ================================
  // AJOUTER UN PATIENT
  // POST (ID généré automatiquement côté serveur)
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