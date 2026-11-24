
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { getApiBaseUrl } from '../config/api.config';

export interface Laboratoire {
  id: string;
  nom: string;
  adresse: string;
  localisation?: string | null;
  ville: string;
  telephone: string;
  email: string;
  agrement: string;
  actif: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

export interface LaboratoireForm {
  nom: string;
  adresse: string;
  localisation: string;
  ville: string;
  telephone: string;
  email: string;
  agrement: string;
  actif: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

export interface TypeTest {
  id: string;
  code: string;
  intitule: string;
  description?: string;
  delaiExecutionHeures?: number;
  instructionsPrelevement?: string;
}

export interface LaboratoireAvecTypesRequest {
  laboratoire: LaboratoireForm;
  typesTestsIds: string[];
}

@Injectable({
  providedIn: 'root'
})
export class LaboratoireService {

  private readonly apiBaseUrl = getApiBaseUrl();

  private readonly apiUrl =
    `${this.apiBaseUrl}/laboratoires`;

  private readonly typesTestsUrl =
    `${this.apiBaseUrl}/types-tests`;

  constructor(private http: HttpClient) {}

  obtenirTous(): Observable<Laboratoire[]> {
    return this.http.get<Laboratoire[]>(this.apiUrl, {
      withCredentials: true
    });
  }

  obtenirActifs(): Observable<Laboratoire[]> {
    return this.http.get<Laboratoire[]>(
      `${this.apiUrl}/actifs`,
      { withCredentials: true }
    );
  }

  obtenirParId(id: string): Observable<Laboratoire> {
    return this.http.get<Laboratoire>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  obtenirTousTypesTests(): Observable<TypeTest[]> {
    return this.http.get<TypeTest[]>(this.typesTestsUrl, {
      withCredentials: true
    });
  }

  obtenirTypesTestsParLaboratoire(
    laboratoireId: string
  ): Observable<TypeTest[]> {
    return this.http.get<TypeTest[]>(
      `${this.apiUrl}/${encodeURIComponent(laboratoireId)}/types-tests`,
      { withCredentials: true }
    );
  }

  creer(data: LaboratoireForm): Observable<Laboratoire> {
    return this.http.post<Laboratoire>(
      this.apiUrl,
      data,
      { withCredentials: true }
    );
  }

  creerAvecTypesTests(
    data: LaboratoireAvecTypesRequest
  ): Observable<Laboratoire> {
    return this.http.post<Laboratoire>(
      `${this.apiUrl}/avec-types-tests`,
      data,
      { withCredentials: true }
    );
  }

  modifier(
    id: string,
    data: LaboratoireForm
  ): Observable<Laboratoire> {
    return this.http.put<Laboratoire>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      data,
      { withCredentials: true }
    );
  }

  modifierTypesTests(
    laboratoireId: string,
    typesTestsIds: string[]
  ): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/${encodeURIComponent(laboratoireId)}/types-tests`,
      typesTestsIds,
      { withCredentials: true }
    );
  }

  activer(id: string): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/${encodeURIComponent(id)}/activer`,
      {},
      { withCredentials: true }
    );
  }

  desactiver(id: string): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/${encodeURIComponent(id)}/desactiver`,
      {},
      { withCredentials: true }
    );
  }

  supprimer(id: string): Observable<any> {
    return this.http.delete(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }
}
