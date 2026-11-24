
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { getApiBaseUrl } from '../config/api.config';

export interface AgentLivraison {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  motDePasseHash: string;
  actif: boolean;
  role: string;
  idVehicule: string | null;
  zoneAffectee: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class AgentLivraisonService {

  private readonly apiUrl =
    `${getApiBaseUrl()}/agents-livraison`;

  constructor(private http: HttpClient) {}

  getAgents(): Observable<AgentLivraison[]> {
    return this.http.get<AgentLivraison[]>(
      this.apiUrl,
      { withCredentials: true }
    );
  }

  getAgent(id: string): Observable<AgentLivraison> {
    return this.http.get<AgentLivraison>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  ajouterAgent(
    agent: AgentLivraison
  ): Observable<AgentLivraison> {
    return this.http.post<AgentLivraison>(
      this.apiUrl,
      agent,
      { withCredentials: true }
    );
  }

  modifierAgent(
    id: string,
    agent: AgentLivraison
  ): Observable<AgentLivraison> {
    return this.http.put<AgentLivraison>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      agent,
      { withCredentials: true }
    );
  }

  activerAgent(id: string): Observable<AgentLivraison> {
    return this.http.put<AgentLivraison>(
      `${this.apiUrl}/${encodeURIComponent(id)}/activer`,
      {},
      { withCredentials: true }
    );
  }

  desactiverAgent(id: string): Observable<AgentLivraison> {
    return this.http.put<AgentLivraison>(
      `${this.apiUrl}/${encodeURIComponent(id)}/desactiver`,
      {},
      { withCredentials: true }
    );
  }

  supprimerAgent(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }
}
