
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { getApiBaseUrl } from '../config/api.config';

// =====================================================
// TYPES ET INTERFACES
// =====================================================

export type StatutMissionLivraison =
  | 'PLANIFIEE'
  | 'EN_COURS'
  | 'TERMINEE'
  | 'ANNULEE';

export type ModeTransport = 'voiture' | 'moto';

export interface AgentLivraison {
  id: string;
  nom?: string;
  prenom?: string;
  actif?: boolean;
  idVehicule?: string | null;
  zoneAffectee?: string | null;
}

export interface DemandeMission {
  id: string;
  reference?: string;
}

export interface EchantillonMission {
  id: string;
  codeBarreQR?: string;
  statut: string;
  datePriseEnCharge?: string | null;
  dateLivraison?: string | null;
  demande?: DemandeMission | null;
  demandeId?: string | null;
  demandeReference?: string | null;
}

export interface MissionLivraison {
  id: string;
  reference: string;
  agentLivraison: AgentLivraison;
  idVehicule?: string;
  pointDepart?: string;
  destination?: string;
  datePlanifiee: string;
  dateDebut?: string | null;
  dateFin?: string | null;
  statut: StatutMissionLivraison;
  observations?: string;
  echantillons?: EchantillonMission[];
}

export interface NouvelleMissionLivraison {
  agentLivraison: {
    id: string;
  };
  idVehicule: string;
  pointDepart: string;
  destination: string;
  datePlanifiee: string;
  observations?: string;
}

// =====================================================
// COORDONNÉES GPS ET ITINÉRAIRE OSRM
// =====================================================

export interface CoordonneesGPS {
  latitude: number;
  longitude: number;
}

export interface RouteOSRMResponse {
  code: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: {
      type: 'LineString';
      coordinates: Array<[number, number]>;
    };
  }>;
}

// =====================================================
// SERVICE
// =====================================================

@Injectable({
  providedIn: 'root'
})
export class MissionLivraisonService {

  private readonly http = inject(HttpClient);

  // URL API centralisée : local ou réseau Wi-Fi
  private readonly apiUrl = `${getApiBaseUrl()}/missions-livraison`;

  private readonly options = {
    withCredentials: true
  };

  // =====================================================
  // PARAMÈTRES D'ESTIMATION
  // =====================================================

  /**
   * Vitesse moyenne indicative utilisée pour estimer
   * le temps de trajet en moto.
   *
   * Cette valeur peut être adaptée selon les besoins.
   * Elle ne représente pas une donnée de circulation réelle.
   */
  private readonly vitesseMoyenneMotoKmH = 30;

  // =====================================================
  // CALCULER LE TRAJET ROUTIER AVANT LA CRÉATION
  // =====================================================

  calculerItineraireRoutier(
    depart: CoordonneesGPS,
    destination: CoordonneesGPS,
    modeTransport: ModeTransport = 'voiture'
  ): Observable<RouteOSRMResponse> {

    // OSRM attend longitude,latitude et non latitude,longitude.
    // Son profil public "driving" calcule un itinéraire voiture.

    const url =
      'https://router.project-osrm.org/route/v1/driving/' +
      `${depart.longitude},${depart.latitude};` +
      `${destination.longitude},${destination.latitude}` +
      '?overview=full&geometries=geojson&steps=false';

    return this.http.get<RouteOSRMResponse>(url).pipe(

      map(reponse => {

        const route = reponse.routes?.[0];

        if (!route) {
          return reponse;
        }

        // Pour la voiture, on conserve la durée OSRM.
        if (modeTransport === 'voiture') {
          return reponse;
        }

        // Pour la moto, on conserve la géométrie et la distance
        // de l'itinéraire routier, mais on calcule une estimation
        // indicative à partir d'une vitesse moyenne paramétrable.

        const distanceKm = route.distance / 1000;

        const dureeSecondes =
          (distanceKm / this.vitesseMoyenneMotoKmH) * 3600;

        return {
          ...reponse,
          routes: reponse.routes?.map((element, index) => {

            if (index !== 0) {
              return element;
            }

            return {
              ...element,
              duration: dureeSecondes
            };
          })
        };
      })
    );
  }

  // =====================================================
  // RÉCUPÉRER TOUTES LES MISSIONS
  // =====================================================

  getToutesLesMissions(): Observable<MissionLivraison[]> {

    return this.http.get<MissionLivraison[]>(
      this.apiUrl,
      this.options
    );
  }

  // =====================================================
  // RÉCUPÉRER UNE MISSION PAR ID
  // =====================================================

  getMissionParId(id: string): Observable<MissionLivraison> {

    return this.http.get<MissionLivraison>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      this.options
    );
  }

  // =====================================================
  // RÉCUPÉRER UNE MISSION PAR RÉFÉRENCE
  // =====================================================

  getMissionParReference(
    reference: string
  ): Observable<MissionLivraison> {

    return this.http.get<MissionLivraison>(
      `${this.apiUrl}/reference/${encodeURIComponent(reference)}`,
      this.options
    );
  }

  // =====================================================
  // RÉCUPÉRER LES MISSIONS D'UN AGENT
  // =====================================================

  getMissionsParAgent(agentId: string): Observable<MissionLivraison[]> {

    return this.http.get<MissionLivraison[]>(
      `${this.apiUrl}/agent/${encodeURIComponent(agentId)}`,
      this.options
    );
  }

  // =====================================================
  // RÉCUPÉRER LES MISSIONS PAR STATUT
  // =====================================================

  getMissionsParStatut(
    statut: StatutMissionLivraison
  ): Observable<MissionLivraison[]> {

    return this.http.get<MissionLivraison[]>(
      `${this.apiUrl}/statut/${encodeURIComponent(statut)}`,
      this.options
    );
  }

  // =====================================================
  // CRÉER UNE MISSION
  // =====================================================

  creerMission(
    mission: NouvelleMissionLivraison
  ): Observable<MissionLivraison> {

    const donnees: NouvelleMissionLivraison = {

      agentLivraison: {
        id: mission.agentLivraison.id
      },

      idVehicule: mission.idVehicule.trim(),

      pointDepart: mission.pointDepart.trim(),

      destination: mission.destination.trim(),

      datePlanifiee: mission.datePlanifiee,

      observations: mission.observations?.trim() || ''
    };

    return this.http.post<MissionLivraison>(
      this.apiUrl,
      donnees,
      this.options
    );
  }

  // =====================================================
  // MODIFIER UNE MISSION
  // =====================================================

  modifierMission(
    id: string,
    mission: Partial<MissionLivraison>
  ): Observable<MissionLivraison> {

    return this.http.put<MissionLivraison>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      mission,
      this.options
    );
  }

  // =====================================================
  // SUPPRIMER UNE MISSION
  // =====================================================

  supprimerMission(id: string): Observable<void> {

    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      this.options
    );
  }

  // =====================================================
  // DÉMARRER UNE MISSION
  // =====================================================

  demarrerMission(id: string): Observable<MissionLivraison> {

    return this.http.put<MissionLivraison>(
      `${this.apiUrl}/${encodeURIComponent(id)}/demarrer`,
      {},
      this.options
    );
  }

  // =====================================================
  // TERMINER UNE MISSION
  // =====================================================

  terminerMission(id: string): Observable<MissionLivraison> {

    return this.http.put<MissionLivraison>(
      `${this.apiUrl}/${encodeURIComponent(id)}/terminer`,
      {},
      this.options
    );
  }

  // =====================================================
  // ANNULER UNE MISSION
  // =====================================================

  annulerMission(id: string): Observable<MissionLivraison> {

    return this.http.put<MissionLivraison>(
      `${this.apiUrl}/${encodeURIComponent(id)}/annuler`,
      {},
      this.options
    );
  }

  // =====================================================
  // RÉCUPÉRER LES ÉCHANTILLONS D'UNE MISSION
  // =====================================================

  getEchantillonsParMission(
    missionId: string
  ): Observable<EchantillonMission[]> {

    return this.http.get<EchantillonMission[]>(
      `${this.apiUrl}/${encodeURIComponent(missionId)}/echantillons`,
      this.options
    );
  }

  // =====================================================
  // RÉCUPÉRER LES ÉCHANTILLONS AVEC LEURS DÉTAILS
  // =====================================================

  getEchantillonsDetailsParMission(
    missionId: string
  ): Observable<EchantillonMission[]> {

    return this.http.get<EchantillonMission[]>(
      `${this.apiUrl}/${encodeURIComponent(missionId)}/echantillons-details`,
      this.options
    );
  }

  // =====================================================
  // AJOUTER UN ÉCHANTILLON À UNE MISSION
  // =====================================================

  ajouterEchantillon(
    missionId: string,
    echantillonId: string
  ): Observable<MissionLivraison> {

    return this.http.put<MissionLivraison>(
      `${this.apiUrl}/${encodeURIComponent(missionId)}/echantillons/${encodeURIComponent(echantillonId)}`,
      {},
      this.options
    );
  }

  // =====================================================
  // RETIRER UN ÉCHANTILLON D'UNE MISSION
  // =====================================================

  retirerEchantillon(
    missionId: string,
    echantillonId: string
  ): Observable<MissionLivraison> {

    return this.http.delete<MissionLivraison>(
      `${this.apiUrl}/${encodeURIComponent(missionId)}/echantillons/${encodeURIComponent(echantillonId)}`,
      this.options
    );
  }

  // =====================================================
  // PRENDRE EN CHARGE UN ÉCHANTILLON
  // =====================================================

  prendreEnChargeEchantillon(
    missionId: string,
    echantillonId: string
  ): Observable<unknown> {

    const url =
      `${this.apiUrl}/${encodeURIComponent(missionId)}` +
      `/echantillons/${encodeURIComponent(echantillonId)}` +
      '/prise-en-charge';

    console.log('[API] Prise en charge échantillon :', url);

    return this.http.put<unknown>(
      url,
      {},
      this.options
    );
  }

  // =====================================================
  // CONFIRMER LA LIVRAISON D'UN ÉCHANTILLON
  // =====================================================

  livrerEchantillon(
    missionId: string,
    echantillonId: string
  ): Observable<unknown> {

    const url =
      `${this.apiUrl}/${encodeURIComponent(missionId)}` +
      `/echantillons/${encodeURIComponent(echantillonId)}` +
      '/livrer';

    console.log('[API] Confirmation livraison échantillon :', url);

    return this.http.put<unknown>(
      url,
      {},
      this.options
    );
  }
}
