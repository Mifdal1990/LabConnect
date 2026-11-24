
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { getApiBaseUrl } from '../config/api.config';

export interface LaboratoireAffectation {
  id: string;
  nom?: string;
  adresse?: string;
  ville?: string;
  telephone?: string;
  email?: string;
  agrement?: string;
  actif?: boolean;
}

export interface LaboratoirePersonnel extends LaboratoireAffectation {
  nom: string;
  actif: boolean;
}

export interface PersonnelLaboratoire {
  id?: string;
  nom: string;
  prenom: string;
  email?: string;
  telephone?: string;
  actif: boolean;
  role?: string;
  matriculeLabo: string;
  specialiteAnalyse?: string;
  motDePasseHash?: string;
  laboratoires?: LaboratoireAffectation[];
}

@Injectable({
  providedIn: 'root'
})
export class PersonnelLaboratoireService {

  private readonly http = inject(HttpClient);

  // URL dynamique : localhost ou adresse IP du réseau local
  private readonly apiUrl =
    `${getApiBaseUrl()}/personnels-laboratoire`;

  private readonly options = {
    withCredentials: true
  };

  getAll(): Observable<PersonnelLaboratoire[]> {
    return this.http.get<PersonnelLaboratoire[]>(
      this.apiUrl,
      this.options
    );
  }

  getById(id: string): Observable<PersonnelLaboratoire> {
    return this.http.get<PersonnelLaboratoire>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      this.options
    );
  }

  ajouter(
    personnel: PersonnelLaboratoire
  ): Observable<PersonnelLaboratoire> {
    return this.http.post<PersonnelLaboratoire>(
      this.apiUrl,
      personnel,
      this.options
    );
  }

  modifier(
    id: string,
    personnel: PersonnelLaboratoire
  ): Observable<PersonnelLaboratoire> {
    return this.http.put<PersonnelLaboratoire>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      personnel,
      this.options
    );
  }

  activer(id: string): Observable<PersonnelLaboratoire> {
    return this.http.put<PersonnelLaboratoire>(
      `${this.apiUrl}/${encodeURIComponent(id)}/activer`,
      {},
      this.options
    );
  }

  desactiver(id: string): Observable<PersonnelLaboratoire> {
    return this.http.put<PersonnelLaboratoire>(
      `${this.apiUrl}/${encodeURIComponent(id)}/desactiver`,
      {},
      this.options
    );
  }

  supprimer(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      this.options
    );
  }
}
