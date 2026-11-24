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
  dateNaissance?: string;
  genre?: string;
  numSecuriteSociale?: string;
  mutuelle?: string;
  telephone?: string;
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

export interface Medecin {
  id: string;
  nom: string;
  prenom: string;
  specialite?: string;
  email?: string;
  cabinetMedical?: CabinetMedicalRef | null;
  cabinetMedicalId?: string;
  utilisateur?: {
    id?: string;
    email?: string;
  };
}

export interface Laboratoire {
  id: string;
  nom: string;
  adresse?: string;
  ville?: string;
  telephone?: string;
  email?: string;
  agrement?: string;
  actif?: boolean;
}

export interface TypeTest {
  id: string;
  code: string;
  intitule: string;
  description?: string;
  delaiExecutionHeures?: number;
  instructionsPrelevement?: string;
}

export type StatutDemande =
  | 'EN_ATTENTE'
  | 'ECHANTILLON_COLLECTE'
  | 'PRIS_EN_CHARGE'
  | 'EN_COURS_DE_TRAITEMENT'
  | 'TERMINE'
  | 'ANNULE';

export interface DemandeAnalyse {
  id: string;
  reference: string;
  dateCreation: string;
  statut: StatutDemande;
  remarques?: string;
  patient: Patient;
  medecin: Medecin;
  laboratoire?: Laboratoire;
  tests: TypeTest[];
}

export interface DemandeAnalyseCreation {
  remarques?: string;
  patient: { id: string };
  medecin: { id: string };
  laboratoire: { id: string };
  tests: { id: string }[];
}

@Injectable({
  providedIn: 'root'
})
export class DemandeAnalyseService {

  private readonly apiBaseUrl = getApiBaseUrl();

  private readonly apiUrl =
    `${this.apiBaseUrl}/demandes`;

  private readonly patientsUrl =
    `${this.apiBaseUrl}/patients`;

  private readonly medecinsUrl =
    `${this.apiBaseUrl}/medecins`;

  private readonly testsUrl =
    `${this.apiBaseUrl}/types-tests`;

  private readonly laboratoiresUrl =
    `${this.apiBaseUrl}/laboratoires`;

  constructor(private http: HttpClient) {}

  // =========================================================
  // DEMANDES D'ANALYSE
  // =========================================================

  getToutesLesDemandes(): Observable<DemandeAnalyse[]> {
    return this.http.get<DemandeAnalyse[]>(
      this.apiUrl,
      { withCredentials: true }
    );
  }

  getDemandeParId(id: string): Observable<DemandeAnalyse> {
    return this.http.get<DemandeAnalyse>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  creerDemande(
    demande: DemandeAnalyseCreation
  ): Observable<DemandeAnalyse> {
    return this.http.post<DemandeAnalyse>(
      this.apiUrl,
      demande,
      { withCredentials: true }
    );
  }

  supprimerDemande(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  changerStatut(
    id: string,
    statut: StatutDemande
  ): Observable<DemandeAnalyse> {
    return this.http.put<DemandeAnalyse>(
      `${this.apiUrl}/${encodeURIComponent(id)}/statut`,
      null,
      {
        params: { statut },
        withCredentials: true
      }
    );
  }

  // =========================================================
  // PATIENTS (avec support multi-cabinets et filtre optionnel par cabinetId)
  // =========================================================

  getPatients(cabinetId?: string): Observable<Patient[]> {
    const url =
      cabinetId && cabinetId.trim() !== ''
        ? `${this.patientsUrl}?cabinetId=${encodeURIComponent(cabinetId.trim())}`
        : this.patientsUrl;

    return this.http.get<Patient[]>(
      url,
      { withCredentials: true }
    );
  }

  // =========================================================
  // MEDECINS
  // =========================================================

  getMedecins(): Observable<Medecin[]> {
    return this.http.get<Medecin[]>(
      this.medecinsUrl,
      { withCredentials: true }
    );
  }

  // =========================================================
  // TYPES DE TESTS
  // =========================================================

  // Conserve la récupération de tous les types de tests.
  getTypesTests(): Observable<TypeTest[]> {
    return this.http.get<TypeTest[]>(
      this.testsUrl,
      { withCredentials: true }
    );
  }

  // Récupère uniquement les tests associés à un laboratoire.
  getTypesTestsParLaboratoire(
    laboratoireId: string
  ): Observable<TypeTest[]> {
    return this.http.get<TypeTest[]>(
      `${this.laboratoiresUrl}/${encodeURIComponent(laboratoireId)}/types-tests`,
      { withCredentials: true }
    );
  }

  // =========================================================
  // LABORATOIRES
  // =========================================================

  // Récupère uniquement les laboratoires actifs.
  getLaboratoiresActifs(): Observable<Laboratoire[]> {
    return this.http.get<Laboratoire[]>(
      `${this.laboratoiresUrl}/actifs`,
      { withCredentials: true }
    );
  }
}