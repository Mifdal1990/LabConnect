import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  OnDestroy,
  Output,
  PLATFORM_ID,
  ViewChild,
  inject
} from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { catchError, of } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { MissionLivraisonService } from '../mission-livraison.service';
import type { RouteOSRMResponse } from '../mission-livraison.service';

// ============================================================
// INTERFACES
// ============================================================

interface AgentLivraison {
  id: string;
  nom?: string;
  prenom?: string;
  idVehicule?: string | null;
  zoneAffectee?: string | null;
  actif?: boolean;
  actifCompte?: boolean;
}

interface CabinetMedical {
  id: string;
  nom?: string;
  adresse?: string;
  ville?: string;
  latitude?: number | null;
  longitude?: number | null;
  telephone?: string | null;
}

interface Laboratoire {
  id: string;
  nom?: string;
  adresse?: string;
  ville?: string;
  latitude?: number | null;
  longitude?: number | null;
  telephone?: string | null;
}

interface MissionExistante {
  id?: string;
  reference?: string;
  idVehicule?: string;
  pointDepart?: string;
  destination?: string;
  datePlanifiee?: string;
  statut?: string;
}

interface DemandeEchantillon {
  id?: string;
  reference?: string;
  medecin?: {
    cabinetMedical?: CabinetMedical | null;
  } | null;
  laboratoire?: Laboratoire | null;
}

/** Les valeurs correspondent exactement aux boutons du HTML. */
type ModeTransport = 'voiture' | 'moto';

export interface Echantillon {
  id: string;
  codeBarreQR: string;
  statut: string;
  missionLivraisonId?: string | null;
  datePrelevement?: string | null;
  datePriseEnCharge?: string | null;
  dateLivraison?: string | null;
  demande?: DemandeEchantillon | null;
}

// ============================================================
// COMPOSANT
// ============================================================

@Component({
  selector: 'app-mission-livraison-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mission-livraison-form.component.html',
  styleUrl: './mission-livraison-form.component.css'
})
export class MissionLivraisonFormComponent implements OnDestroy {

  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly authService = inject(AuthService);
  private readonly missionService = inject(MissionLivraisonService);
  private readonly route = inject(ActivatedRoute);

  private leaflet?: typeof import('leaflet');
  private carte?: import('leaflet').Map;
  private marqueurs?: import('leaflet').LayerGroup;
  private coucheItineraire?: import('leaflet').GeoJSON;
  private elementCarte?: HTMLDivElement;

  private numeroCalculItineraire = 0;

  private distanceRouteMetres = 0;
  private dureeVoitureSecondes = 0;

  // Estimation indicative, et non un véritable profil moto OSRM.
  private readonly vitesseMoyenneMotoKmh = 30;

  @ViewChild('carteItineraire')
  set carteItineraireElement(
    element: ElementRef<HTMLDivElement> | undefined
  ) {
    if (!element) {
      this.elementCarte = undefined;
      this.detruireCarte();
      return;
    }

    this.elementCarte = element.nativeElement;

    if (isPlatformBrowser(this.platformId)) {
      void this.initialiserCarte(element.nativeElement);
    }
  }

  private readonly apiBaseUrl = this.construireApiBaseUrl();

  private readonly apiMissions =
    `${this.apiBaseUrl}/missions-livraison`;

  private readonly apiAgents =
    `${this.apiBaseUrl}/agents-livraison`;

  private readonly apiEchantillons =
    `${this.apiBaseUrl}/echantillons`;

  private readonly options = {
    withCredentials: true
  };

  @Output() missionCreee = new EventEmitter<void>();
  @Output() annulation = new EventEmitter<void>();

  agents: AgentLivraison[] = [];
  vehicules: string[] = [];
  destinations: string[] = [];

  echantillonsDisponibles: Echantillon[] = [];
  echantillonsSelectionnes: string[] = [];

  referenceGeneree = '';

  // ============================================================
  // AGENT CONNECTÉ
  // ============================================================

  agentId = '';
  idVehiculeSelectionne = '';

  // ============================================================
  // ITINÉRAIRE
  // ============================================================

  cabinetId = '';
  pointDepartSelectionne = '';
  destinationSelectionnee = '';

  cabinetSelectionne?: CabinetMedical;
  laboratoireSelectionne?: Laboratoire;

  // ============================================================
  // CARTE ET TRANSPORT
  // ============================================================

  carteVisible = false;
  calculItineraireEnCours = false;

  distanceItineraire = '';
  dureeItineraire = '';
  erreurCarte = '';

  modeTransport: ModeTransport = 'voiture';

  dureeVoiture = '';
  dureeMoto = '';
  dureeMotoIndicative = false;

  // ============================================================
  // FORMULAIRE
  // ============================================================

  datePlanifiee = '';
  observations = '';

  chargement = false;
  chargementDonnees = false;
  chargementEchantillons = false;

  erreur = '';
  succes = '';

  // ============================================================
  // CONSTRUCTEUR
  // ============================================================

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const idsDepuisItineraire =
        this.route.snapshot.queryParamMap.get('echantillons');

      if (idsDepuisItineraire) {
        this.echantillonsSelectionnes = [
          ...new Set(
            idsDepuisItineraire
              .split(',')
              .map(id => id.trim())
              .filter(id => id.length > 0)
          )
        ];

        console.log(
          '[MISSION] Échantillons reçus depuis la carte :',
          this.echantillonsSelectionnes
        );
      }

      this.initialiserAgentConnecte();
      this.chargerDonnees();
      this.chargerEchantillonsDisponibles();
    }
  }

  // ============================================================
  // URL API
  // ============================================================

  private construireApiBaseUrl(): string {
    if (isPlatformBrowser(this.platformId)) {
      return `https://${window.location.hostname || 'localhost'}:8084/api`;
    }

    return 'https://localhost:8084/api';
  }

  // ============================================================
  // INITIALISATION DE L'AGENT CONNECTÉ
  // ============================================================

  private initialiserAgentConnecte(): void {
    const utilisateur = this.authService.getCurrentUser();

    if (!utilisateur || !utilisateur.id) {
      this.erreur =
        'Aucun utilisateur connecté. Veuillez vous reconnecter.';
      return;
    }

    if (String(utilisateur.role).toUpperCase() !== 'AGENT_LIVRAISON') {
      this.erreur =
        'Seul un agent de livraison peut créer une mission.';
      return;
    }

    this.agentId = utilisateur.id;
  }

  // ============================================================
  // CHARGEMENT DES AGENTS ET DES MISSIONS
  // ============================================================

  chargerDonnees(): void {
    this.chargementDonnees = true;

    let agentsTermines = false;
    let missionsTerminees = false;

    const terminer = (): void => {
      if (agentsTermines && missionsTerminees) {
        this.chargementDonnees = false;
      }
    };

    this.http.get<AgentLivraison[]>(
      this.apiAgents,
      this.options
    ).subscribe({
      next: donnees => {
        const liste = Array.isArray(donnees) ? donnees : [];

        this.agents = liste.filter(agent =>
          !!agent?.id &&
          agent.actif !== false &&
          agent.actifCompte !== false
        );

        this.vehicules = this.valeursUniques(
          this.agents.map(agent => agent.idVehicule ?? undefined)
        );

        const agentConnecte = this.agents.find(
          agent => agent.id === this.agentId
        );

        if (!agentConnecte) {
          this.idVehiculeSelectionne = '';
          this.erreur =
            'Votre compte ne correspond à aucun agent de livraison actif. Vérifiez votre fiche agent.';
        } else {
          this.idVehiculeSelectionne =
            agentConnecte.idVehicule?.trim() ?? '';

          if (!this.idVehiculeSelectionne) {
            this.erreur =
              'Aucun véhicule n’est affecté à votre compte agent. Vérifiez votre fiche agent.';
          }
        }

        console.log('[MISSION] Agent connecté :', agentConnecte);
        console.log('[MISSION] Agents chargés :', this.agents);

        agentsTermines = true;
        terminer();
      },

      error: err => {
        console.error('[MISSION] Erreur chargement agents :', err);

        this.erreur =
          'Impossible de charger les agents : ' +
          this.extraireErreur(err);

        agentsTermines = true;
        terminer();
      }
    });

    this.http.get<MissionExistante[]>(
      this.apiMissions,
      this.options
    ).subscribe({
      next: donnees => {
        const missions = Array.isArray(donnees) ? donnees : [];

        this.destinations = this.valeursUniques(
          missions.map(mission => mission.destination)
        );

        console.log('[MISSION] Missions chargées :', missions);

        missionsTerminees = true;
        terminer();
      },

      error: err => {
        console.error('[MISSION] Erreur chargement missions :', err);
        missionsTerminees = true;
        terminer();
      }
    });
  }

  // ============================================================
  // AGENT CONNECTÉ
  // ============================================================

  get agentSelectionne(): AgentLivraison | undefined {
    return this.agents.find(agent => agent.id === this.agentId);
  }

  get nomAgentConnecte(): string {
    const agent = this.agentSelectionne;

    if (!agent) {
      return this.agentId || 'Agent non identifié';
    }

    return `${agent.prenom || ''} ${agent.nom || ''}`.trim()
      || agent.id;
  }

  onAgentChange(): void {
    // L'agent est automatiquement déterminé par AuthService.
  }

  // ============================================================
  // CHOIX DU MODE DE TRANSPORT
  // ============================================================

  selectionnerModeTransport(mode: ModeTransport): void {
    if (mode !== 'voiture' && mode !== 'moto') {
      return;
    }

    this.modeTransport = mode;
    this.actualiserDureeSelonTransport();

    console.log(
      '[MISSION] Mode de transport sélectionné :',
      this.modeTransport
    );
  }

  changerModeTransport(mode: ModeTransport): void {
    this.selectionnerModeTransport(mode);
  }

  estModeTransport(mode: ModeTransport): boolean {
    return this.modeTransport === mode;
  }

  get libelleModeTransport(): string {
    return this.modeTransport === 'moto' ? 'Moto' : 'Voiture';
  }

  get libelleDureeItineraire(): string {
    return this.modeTransport === 'moto'
      ? 'Durée estimée moto'
      : 'Durée routière voiture';
  }

  private actualiserDureeSelonTransport(): void {
    if (!this.distanceRouteMetres || !this.dureeVoitureSecondes) {
      this.dureeItineraire = '';
      this.dureeMotoIndicative = false;
      return;
    }

    if (this.modeTransport === 'voiture') {
      this.dureeItineraire = this.dureeVoiture;
      this.dureeMotoIndicative = false;
      return;
    }

    this.dureeItineraire = this.dureeMoto;
    this.dureeMotoIndicative = true;
  }

  private calculerDureeMotoIndicative(distanceMetres: number): string {
    const distanceKm = distanceMetres / 1000;

    const dureeMinutes =
      (distanceKm / this.vitesseMoyenneMotoKmh) * 60;

    const minutes = Math.max(1, Math.ceil(dureeMinutes));

    return this.formaterDuree(minutes);
  }

  private formaterDuree(minutes: number): string {
    const valeur = Math.max(1, Math.round(minutes));

    if (valeur < 60) {
      return `${valeur} min`;
    }

    const heures = Math.floor(valeur / 60);
    const minutesRestantes = valeur % 60;

    if (minutesRestantes === 0) {
      return `${heures} h`;
    }

    return `${heures} h ${minutesRestantes} min`;
  }

  // ============================================================
  // INFORMATIONS D'UN ÉCHANTILLON
  // ============================================================

  private obtenirCabinet(
    echantillon: Echantillon
  ): CabinetMedical | undefined {
    return echantillon.demande?.medecin?.cabinetMedical
      ?? undefined;
  }

  private obtenirLaboratoire(
    echantillon: Echantillon
  ): Laboratoire | undefined {
    return echantillon.demande?.laboratoire
      ?? undefined;
  }

  private construireAdresse(
    lieu?: {
      nom?: string;
      adresse?: string;
      ville?: string;
    }
  ): string {
    if (!lieu) {
      return '';
    }

    return [
      lieu.nom,
      lieu.adresse,
      lieu.ville
    ]
      .filter(valeur =>
        typeof valeur === 'string' && valeur.trim().length > 0
      )
      .map(valeur => valeur!.trim())
      .join(' — ');
  }

  private coordonneesValides(
    latitude: number | null | undefined,
    longitude: number | null | undefined
  ): boolean {
    return typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 && latitude <= 90 &&
      longitude >= -180 && longitude <= 180;
  }

  private echantillonPossedeItineraire(
    echantillon: Echantillon
  ): boolean {
    const cabinet = this.obtenirCabinet(echantillon);
    const laboratoire = this.obtenirLaboratoire(echantillon);

    return !!(
      cabinet?.id &&
      cabinet.adresse?.trim() &&
      this.coordonneesValides(cabinet.latitude, cabinet.longitude) &&
      laboratoire?.id &&
      laboratoire.adresse?.trim() &&
      this.coordonneesValides(
        laboratoire.latitude,
        laboratoire.longitude
      )
    );
  }

  // ============================================================
  // COMPATIBILITÉ DES ÉCHANTILLONS
  // ============================================================

  estEchantillonCompatible(echantillon: Echantillon): boolean {
    const cabinet = this.obtenirCabinet(echantillon);
    const laboratoire = this.obtenirLaboratoire(echantillon);

    if (!cabinet?.id || !laboratoire?.id) {
      return false;
    }

    if (this.echantillonsSelectionnes.length === 0) {
      return true;
    }

    const premierId = this.echantillonsSelectionnes[0];

    const premier = this.echantillonsDisponibles.find(
      element => element.id === premierId
    );

    if (!premier) {
      return true;
    }

    const cabinetPremier = this.obtenirCabinet(premier);
    const laboratoirePremier = this.obtenirLaboratoire(premier);

    return (
      cabinetPremier?.id === cabinet.id &&
      laboratoirePremier?.id === laboratoire.id
    );
  }

  getMotifIndisponibilite(echantillon: Echantillon): string {
    const cabinet = this.obtenirCabinet(echantillon);
    const laboratoire = this.obtenirLaboratoire(echantillon);

    if (!cabinet?.id || !laboratoire?.id) {
      return 'Le cabinet médical ou le laboratoire de cet échantillon n’est pas renseigné.';
    }

    if (
      this.echantillonsSelectionnes.length > 0 &&
      !this.estEchantillonCompatible(echantillon)
    ) {
      return 'Cet échantillon appartient à un autre cabinet ou laboratoire.';
    }

    return '';
  }

  // ============================================================
  // ÉCHANTILLONS DISPONIBLES
  // ============================================================

  chargerEchantillonsDisponibles(): void {
    this.chargementEchantillons = true;

    this.http.get<Echantillon[]>(
      this.apiEchantillons,
      this.options
    ).subscribe({
      next: donnees => {
        const liste = Array.isArray(donnees) ? donnees : [];

        console.log('[MISSION] Réponse API échantillons :', liste);

        this.echantillonsDisponibles = liste.filter(echantillon => {
          if (!echantillon?.id) {
            return false;
          }

          const statut = String(
            echantillon.statut || ''
          ).trim().toUpperCase();

          const missionId = echantillon.missionLivraisonId;

          const statutAutorise = statut === 'PRELEVE';

          const nonAffecte =
            missionId == null ||
            String(missionId).trim() === '';

          return statutAutorise && nonAffecte;
        });

        const idsDisponibles = new Set(
          this.echantillonsDisponibles.map(echantillon => echantillon.id)
        );

        this.echantillonsSelectionnes =
          this.echantillonsSelectionnes.filter(
            id => idsDisponibles.has(id)
          );

        this.actualiserItineraire();

        console.log(
          '[MISSION] Échantillons PRELEVE disponibles :',
          this.echantillonsDisponibles
        );

        this.chargementEchantillons = false;
      },

      error: (err: HttpErrorResponse) => {
        console.error('[MISSION] Erreur chargement échantillons :', err);

        this.echantillonsDisponibles = [];
        this.chargementEchantillons = false;

        this.erreur =
          'Impossible de charger les échantillons : ' +
          this.extraireErreur(err);
      }
    });
  }

  // ============================================================
  // SÉLECTION DES ÉCHANTILLONS
  // ============================================================

  changerSelectionEchantillon(
    id: string,
    coche: boolean
  ): void {
    const echantillon = this.echantillonsDisponibles.find(
      element => element.id === id
    );

    if (!echantillon) {
      return;
    }

    if (coche) {
      if (!this.estEchantillonCompatible(echantillon)) {
        this.erreur = this.getMotifIndisponibilite(echantillon);
        return;
      }

      if (!this.echantillonsSelectionnes.includes(id)) {
        this.echantillonsSelectionnes = [
          ...this.echantillonsSelectionnes,
          id
        ];
      }
    } else {
      this.echantillonsSelectionnes =
        this.echantillonsSelectionnes.filter(
          echantillonId => echantillonId !== id
        );
    }

    this.actualiserItineraire();

    this.erreur = '';
    this.succes = '';
  }

  estSelectionne(id: string): boolean {
    return this.echantillonsSelectionnes.includes(id);
  }

  // ============================================================
  // SYNCHRONISATION AUTOMATIQUE DE L'ITINÉRAIRE
  // ============================================================

  private actualiserItineraire(): void {
    if (this.echantillonsSelectionnes.length === 0) {
      this.numeroCalculItineraire++;

      this.cabinetId = '';
      this.pointDepartSelectionne = '';
      this.destinationSelectionnee = '';

      this.cabinetSelectionne = undefined;
      this.laboratoireSelectionne = undefined;

      this.carteVisible = false;
      this.calculItineraireEnCours = false;

      this.distanceItineraire = '';
      this.dureeItineraire = '';
      this.dureeVoiture = '';
      this.dureeMoto = '';

      this.distanceRouteMetres = 0;
      this.dureeVoitureSecondes = 0;
      this.dureeMotoIndicative = false;

      this.erreurCarte = '';

      return;
    }

    const premierId = this.echantillonsSelectionnes[0];

    const premier = this.echantillonsDisponibles.find(
      element => element.id === premierId
    );

    if (!premier) {
      this.numeroCalculItineraire++;
      this.carteVisible = false;
      this.calculItineraireEnCours = false;
      this.erreurCarte = 'L’échantillon sélectionné n’est plus disponible.';
      return;
    }

    const cabinet = this.obtenirCabinet(premier);
    const laboratoire = this.obtenirLaboratoire(premier);

    if (!cabinet || !laboratoire) {
      this.numeroCalculItineraire++;
      this.carteVisible = false;
      this.calculItineraireEnCours = false;
      this.erreurCarte =
        'Le cabinet médical ou le laboratoire de cet échantillon n’est pas renseigné.';
      return;
    }

    this.cabinetSelectionne = cabinet;
    this.laboratoireSelectionne = laboratoire;

    this.cabinetId = cabinet.id;

    this.pointDepartSelectionne = this.construireAdresse(cabinet);
    this.destinationSelectionnee = this.construireAdresse(laboratoire);

    this.carteVisible = this.echantillonPossedeItineraire(premier);

    this.erreurCarte = this.carteVisible
      ? ''
      : 'Les coordonnées GPS du cabinet ou du laboratoire sont manquantes ou invalides. Vous pouvez tout de même créer la mission.';

    if (this.carteVisible) {
      void this.rafraichirCarteEtItineraire();
    } else {
      this.numeroCalculItineraire++;

      this.calculItineraireEnCours = false;
      this.distanceItineraire = '';
      this.dureeItineraire = '';
      this.dureeVoiture = '';
      this.dureeMoto = '';

      this.distanceRouteMetres = 0;
      this.dureeVoitureSecondes = 0;
      this.dureeMotoIndicative = false;
    }

    console.log('[MISSION] Itinéraire synchronisé :', {
      cabinet,
      laboratoire,
      depart: this.pointDepartSelectionne,
      destination: this.destinationSelectionnee
    });
  }

  // ============================================================
  // CARTE LEAFLET
  // ============================================================

  private async initialiserCarte(
    element: HTMLDivElement
  ): Promise<void> {
    try {
      const L = await import('leaflet');

      if (
        this.elementCarte !== element ||
        !this.carteVisible
      ) {
        return;
      }

      this.leaflet = L;

      if (!this.carte) {
        this.carte = L.map(element, {
          zoomControl: true,
          scrollWheelZoom: true
        }).setView([33.5731, -7.5898], 11);

        L.tileLayer(
          'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            maxZoom: 19,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          }
        ).addTo(this.carte);

        this.marqueurs = L.layerGroup().addTo(this.carte);
      }

      window.setTimeout(() => {
        if (!this.carte || this.elementCarte !== element) {
          return;
        }

        this.carte.invalidateSize();
        void this.rafraichirCarteEtItineraire();
      }, 150);

    } catch (error) {
      console.error('[MISSION] Impossible de charger Leaflet :', error);

      this.erreurCarte =
        'Impossible de charger la carte. Vérifiez l’installation de Leaflet.';
    }
  }

  // ============================================================
  // ICÔNES LEAFLET
  // ============================================================

  private creerIconeLieu(
    type: 'CABINET' | 'LABORATOIRE'
  ): import('leaflet').DivIcon {
    const L = this.leaflet!;

    const couleur = type === 'CABINET'
      ? '#168bd5'
      : '#20a66a';

    const lettre = type === 'CABINET' ? 'D' : 'A';

    const html = `
      <div
        style="
          width:34px;
          height:34px;
          display:flex;
          align-items:center;
          justify-content:center;
          box-sizing:border-box;
          border:3px solid #ffffff;
          border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          background:${couleur};
          box-shadow:0 2px 9px rgba(0,0,0,.45);
        "
      >
        <span
          style="
            display:block;
            color:#ffffff;
            font-size:13px;
            font-weight:800;
            line-height:1;
            transform:rotate(45deg);
          "
        >${lettre}</span>
      </div>
    `;

    return L.divIcon({
      className: 'lc-marker-icon',
      html,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -31]
    });
  }

  // ============================================================
  // ACTUALISATION CARTE ET ITINÉRAIRE
  // ============================================================

  private async rafraichirCarteEtItineraire(): Promise<void> {
    const cabinet = this.cabinetSelectionne;
    const laboratoire = this.laboratoireSelectionne;
    const L = this.leaflet;
    const carte = this.carte;

    if (
      !cabinet ||
      !laboratoire ||
      !L ||
      !carte ||
      !this.coordonneesValides(
        cabinet.latitude,
        cabinet.longitude
      ) ||
      !this.coordonneesValides(
        laboratoire.latitude,
        laboratoire.longitude
      )
    ) {
      return;
    }

    const numero = ++this.numeroCalculItineraire;

    this.calculItineraireEnCours = true;

    this.distanceItineraire = '';
    this.dureeItineraire = '';
    this.dureeVoiture = '';
    this.dureeMoto = '';

    this.distanceRouteMetres = 0;
    this.dureeVoitureSecondes = 0;
    this.dureeMotoIndicative = false;

    this.erreurCarte = '';

    this.marqueurs?.clearLayers();
    this.coucheItineraire?.remove();
    this.coucheItineraire = undefined;

    const depart: [number, number] = [
      cabinet.latitude!,
      cabinet.longitude!
    ];

    const arrivee: [number, number] = [
      laboratoire.latitude!,
      laboratoire.longitude!
    ];

    const popupCabinet = `
      <div style="min-width:190px;font-family:Arial,sans-serif;">
        <strong style="color:#168bd5;">
          Départ : ${this.echapperHtml(cabinet.nom || 'Cabinet médical')}
        </strong>
        <br>
        <span>${this.echapperHtml(this.construireAdresse(cabinet))}</span>
        <br>
        <span>
          Téléphone :
          ${this.echapperHtml(cabinet.telephone || 'Non renseigné')}
        </span>
      </div>
    `;

    const popupLaboratoire = `
      <div style="min-width:190px;font-family:Arial,sans-serif;">
        <strong style="color:#159b68;">
          Arrivée : ${this.echapperHtml(laboratoire.nom || 'Laboratoire')}
        </strong>
        <br>
        <span>${this.echapperHtml(this.construireAdresse(laboratoire))}</span>
        <br>
        <span>
          Téléphone :
          ${this.echapperHtml(laboratoire.telephone || 'Non renseigné')}
        </span>
      </div>
    `;

    L.marker(depart, {
      icon: this.creerIconeLieu('CABINET'),
      title: 'Départ : cabinet médical',
      riseOnHover: true
    })
      .bindPopup(popupCabinet)
      .bindTooltip(
        `Départ : ${cabinet.nom || 'Cabinet médical'}`,
        {
          permanent: true,
          direction: 'top',
          offset: [0, -31],
          className: 'lc-tooltip-depart'
        }
      )
      .addTo(this.marqueurs!);

    L.marker(arrivee, {
      icon: this.creerIconeLieu('LABORATOIRE'),
      title: 'Arrivée : laboratoire',
      riseOnHover: true
    })
      .bindPopup(popupLaboratoire)
      .bindTooltip(
        `Arrivée : ${laboratoire.nom || 'Laboratoire'}`,
        {
          permanent: true,
          direction: 'top',
          offset: [0, -31],
          className: 'lc-tooltip-arrivee'
        }
      )
      .addTo(this.marqueurs!);

    carte.fitBounds(
      L.latLngBounds(depart, arrivee),
      {
        padding: [65, 65],
        maxZoom: 15
      }
    );

    carte.invalidateSize();

    this.missionService.calculerItineraireRoutier(
      {
        latitude: depart[0],
        longitude: depart[1]
      },
      {
        latitude: arrivee[0],
        longitude: arrivee[1]
      }
    ).subscribe({
      next: (reponse: RouteOSRMResponse) => {
        if (
          numero !== this.numeroCalculItineraire ||
          !this.carte ||
          !this.leaflet
        ) {
          return;
        }

        const route = reponse.routes?.[0];

        if (!route?.geometry?.coordinates?.length) {
          this.erreurCarte =
            'Aucun itinéraire routier n’a été retourné pour ces coordonnées.';

          this.calculItineraireEnCours = false;
          return;
        }

        this.coucheItineraire = this.leaflet.geoJSON(
          route.geometry,
          {
            style: {
              color: '#168bd5',
              weight: 6,
              opacity: 0.95
            }
          }
        ).addTo(this.carte);

        this.carte.fitBounds(
          this.coucheItineraire.getBounds(),
          {
            padding: [65, 65]
          }
        );

        this.distanceRouteMetres = route.distance;

        this.distanceItineraire =
          `${(route.distance / 1000).toFixed(1)} km`;

        this.dureeVoitureSecondes = route.duration;

        const minutesVoiture = Math.max(
          1,
          Math.ceil(route.duration / 60)
        );

        this.dureeVoiture =
          this.formaterDuree(minutesVoiture);

        this.dureeMoto =
          this.calculerDureeMotoIndicative(route.distance);

        this.actualiserDureeSelonTransport();

        this.calculItineraireEnCours = false;

        console.log('[MISSION] Calcul itinéraire terminé :', {
          distance: this.distanceItineraire,
          dureeVoiture: this.dureeVoiture,
          dureeMotoIndicative: this.dureeMoto,
          modeTransport: this.modeTransport
        });
      },

      error: error => {
        if (numero !== this.numeroCalculItineraire) {
          return;
        }

        console.error('[MISSION] Erreur calcul trajet OSRM :', error);

        this.erreurCarte =
          'Le trajet routier n’a pas pu être calculé. Les deux emplacements restent affichés sur la carte.';

        this.calculItineraireEnCours = false;
      }
    });
  }

  // ============================================================
  // PROTECTION DU CONTENU DES POPUPS
  // ============================================================

  private echapperHtml(valeur: string): string {
    return valeur.replace(/[&<>"']/g, caractere => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[caractere] || caractere));
  }

  // ============================================================
  // DESTRUCTION DE LA CARTE
  // ============================================================

  private detruireCarte(): void {
    this.numeroCalculItineraire++;

    this.carte?.remove();

    this.carte = undefined;
    this.marqueurs = undefined;
    this.coucheItineraire = undefined;
    this.leaflet = undefined;
  }

  ngOnDestroy(): void {
    this.detruireCarte();
  }

  // ============================================================
  // VALEURS UNIQUES
  // ============================================================

  private valeursUniques(
    valeurs: Array<string | undefined | null>
  ): string[] {
    return [
      ...new Set(
        valeurs
          .filter(
            (valeur): valeur is string =>
              typeof valeur === 'string' &&
              valeur.trim().length > 0
          )
          .map(valeur => valeur.trim())
      )
    ].sort((a, b) => a.localeCompare(b, 'fr'));
  }

  // ============================================================
  // VALIDATION DU FORMULAIRE
  // ============================================================

  private validerFormulaire(): string | null {
    const agent = this.agentSelectionne;

    if (!this.agentId || !agent) {
      return 'Impossible d’identifier l’agent connecté.';
    }

    if (!agent.idVehicule?.trim()) {
      return 'Aucun véhicule n’est affecté à cet agent. Vérifiez sa fiche agent.';
    }

    if (!this.cabinetId || !this.pointDepartSelectionne.trim()) {
      return 'Sélectionnez un échantillon avec un cabinet médical renseigné.';
    }

    if (!this.destinationSelectionnee.trim()) {
      return 'Sélectionnez un échantillon avec un laboratoire renseigné.';
    }

    if (!this.cabinetSelectionne || !this.laboratoireSelectionne) {
      return 'Le cabinet médical ou le laboratoire n’est pas renseigné.';
    }

    if (
      this.pointDepartSelectionne.trim().toLocaleLowerCase() ===
      this.destinationSelectionnee.trim().toLocaleLowerCase()
    ) {
      return 'Le départ et la destination doivent être différents.';
    }

    if (!this.datePlanifiee) {
      return 'La date planifiée est obligatoire.';
    }

    if (this.echantillonsSelectionnes.length === 0) {
      return 'Sélectionnez au moins un échantillon.';
    }

    const idsDisponibles = new Set(
      this.echantillonsDisponibles.map(e => e.id)
    );

    if (
      !this.echantillonsSelectionnes.every(
        id => idsDisponibles.has(id)
      )
    ) {
      return 'Un échantillon sélectionné n’est plus disponible. Actualisez la liste.';
    }

    const echantillons = this.echantillonsSelectionnes.map(
      id => this.echantillonsDisponibles.find(e => e.id === id)!
    );

    const premier = echantillons[0];

    if (!premier) {
      return 'Aucun échantillon valide sélectionné.';
    }

    const cabinetPremier = this.obtenirCabinet(premier);
    const laboratoirePremier = this.obtenirLaboratoire(premier);

    for (const echantillon of echantillons) {
      const cabinet = this.obtenirCabinet(echantillon);
      const laboratoire = this.obtenirLaboratoire(echantillon);

      if (
        !cabinet ||
        !laboratoire ||
        cabinet.id !== cabinetPremier?.id ||
        laboratoire.id !== laboratoirePremier?.id
      ) {
        return 'Tous les échantillons doivent appartenir au même cabinet médical et au même laboratoire.';
      }

      if (
        String(echantillon.statut).trim().toUpperCase() !== 'PRELEVE' ||
        (
          echantillon.missionLivraisonId != null &&
          String(echantillon.missionLivraisonId).trim() !== ''
        )
      ) {
        return 'Un échantillon sélectionné n’est plus disponible pour le transport.';
      }
    }

    const dateNormalisee =
      this.datePlanifiee.length === 16
        ? `${this.datePlanifiee}:00`
        : this.datePlanifiee;

    if (Number.isNaN(new Date(dateNormalisee).getTime())) {
      return 'La date planifiée est invalide.';
    }

    return null;
  }

  // ============================================================
  // CRÉATION DE LA MISSION (UNE SEULE MISSION SI CONFLIT D'ÉCHANTILLON)
  // ============================================================

  enregistrer(): void {
    if (
      this.chargement ||
      this.chargementDonnees ||
      this.chargementEchantillons
    ) {
      return;
    }

    this.erreur = '';
    this.succes = '';
    this.referenceGeneree = '';

    const erreurValidation = this.validerFormulaire();

    if (erreurValidation) {
      this.erreur = erreurValidation;
      return;
    }

    const agent = this.agentSelectionne!;

    const dateNormalisee =
      this.datePlanifiee.length === 16
        ? `${this.datePlanifiee}:00`
        : this.datePlanifiee;

    const idsAffecter = [...this.echantillonsSelectionnes];

    const mission = {
      agentLivraison: {
        id: agent.id
      },
      idVehicule: agent.idVehicule!.trim(),
      pointDepart: this.pointDepartSelectionne.trim(),
      destination: this.destinationSelectionnee.trim(),
      datePlanifiee: dateNormalisee,
      statut: 'PLANIFIEE',
      observations: this.observations.trim()
    };

    console.log('[MISSION] Création envoyée :', mission);
    console.log('[MISSION] Échantillons à associer :', idsAffecter);

    this.chargement = true;

    this.http.post<MissionExistante>(
      this.apiMissions,
      mission,
      this.options
    ).subscribe({
      next: reponse => {
        console.log('[MISSION] Réponse création :', reponse);

        if (!reponse?.id) {
          this.chargement = false;

          this.erreur =
            'La mission a été envoyée, mais le serveur n’a pas retourné son identifiant.';

          return;
        }

        this.referenceGeneree = reponse.reference || '';

        this.affecterEchantillonSuivant(
          reponse.id,
          idsAffecter,
          0
        );
      },

      error: (err: HttpErrorResponse) => {
        this.chargement = false;

        this.erreur =
          'Erreur lors de la création de la mission : ' +
          this.extraireErreur(err);

        console.error('[MISSION] Erreur création :', err);
      }
    });
  }

  // ============================================================
  // AFFECTATION SÉQUENTIELLE DES ÉCHANTILLONS
  // SI UN ÉCHANTILLON EST DÉJÀ PRIS, SUPPRIMER LA MISSION VIDE
  // ============================================================

  private affecterEchantillonSuivant(
    missionId: string,
    ids: string[],
    index: number
  ): void {
    if (index >= ids.length) {
      const reference = this.referenceGeneree;
      const nombre = ids.length;

      this.chargement = false;

      this.reinitialiserFormulaire();

      this.succes = reference
        ? `Mission ${reference} créée et ${nombre} échantillon(s) associé(s) avec succès.`
        : `Mission créée et ${nombre} échantillon(s) associé(s) avec succès.`;

      this.missionCreee.emit();

      this.chargerEchantillonsDisponibles();
      this.chargerDonnees();

      return;
    }

    const echantillonId = ids[index];

    const url =
      `${this.apiMissions}/${encodeURIComponent(missionId)}` +
      `/echantillons/${encodeURIComponent(echantillonId)}`;

    console.log(
      `[MISSION] Association ${index + 1}/${ids.length}`,
      {
        missionId,
        echantillonId,
        url
      }
    );

    this.http.put(
      url,
      {},
      this.options
    ).subscribe({
      next: reponse => {
        console.log(
          `[MISSION] Échantillon ${echantillonId} associé :`,
          reponse
        );

        this.affecterEchantillonSuivant(
          missionId,
          ids,
          index + 1
        );
      },

      error: (err: HttpErrorResponse) => {
        console.error(
          '[MISSION] Échec association échantillon, annulation de la mission vide :',
          {
            missionId,
            echantillonId,
            status: err.status,
            response: err.error
          }
        );

        const raison = this.extraireErreur(err);
        const urlSuppression =
          `${this.apiMissions}/${encodeURIComponent(missionId)}`;

        // Supprimer la mission créée pour ne pas laisser
        // une mission sans échantillon quand un autre agent a pris l'échantillon.
        this.http.delete(urlSuppression, this.options).pipe(
          catchError(() => of(null))
        ).subscribe(() => {
          this.chargement = false;
          this.referenceGeneree = '';

          this.erreur =
            `Mission annulée : l'échantillon ${echantillonId} n'a pas pu être associé ` +
            `(${raison}). Aucune mission sans échantillon n'a été conservée.`;

          this.chargerEchantillonsDisponibles();
          this.chargerDonnees();
        });
      }
    });
  }

  // ============================================================
  // RÉINITIALISATION
  // ============================================================

  private reinitialiserFormulaire(): void {
    this.numeroCalculItineraire++;

    this.cabinetId = '';
    this.pointDepartSelectionne = '';
    this.destinationSelectionnee = '';

    this.cabinetSelectionne = undefined;
    this.laboratoireSelectionne = undefined;

    this.carteVisible = false;
    this.calculItineraireEnCours = false;

    this.distanceItineraire = '';
    this.dureeItineraire = '';
    this.dureeVoiture = '';
    this.dureeMoto = '';

    this.distanceRouteMetres = 0;
    this.dureeVoitureSecondes = 0;
    this.dureeMotoIndicative = false;

    this.erreurCarte = '';

    this.datePlanifiee = '';
    this.observations = '';

    this.echantillonsSelectionnes = [];
    this.referenceGeneree = '';

    this.modeTransport = 'voiture';
  }

  // ============================================================
  // ANNULATION
  // ============================================================

  annuler(): void {
    if (!this.chargement) {
      this.annulation.emit();
    }
  }

  // ============================================================
  // EXTRACTION DES ERREURS HTTP
  // ============================================================

  private extraireErreur(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'Serveur inaccessible. Vérifiez Spring Boot, HTTPS, le certificat et CORS.';
    }

    const corps = error.error;

    if (typeof corps === 'string' && corps.trim()) {
      return corps;
    }

    if (corps && typeof corps === 'object') {
      if (corps.message) return String(corps.message);
      if (corps.detail) return String(corps.detail);
      if (corps.error) return String(corps.error);
      if (corps.title) return String(corps.title);
    }

    switch (error.status) {
      case 400:
        return 'Données invalides. Vérifiez les données envoyées au serveur.';

      case 401:
        return 'Session expirée. Veuillez vous reconnecter.';

      case 403:
        return 'Accès refusé. Vérifiez le rôle et les autorisations du contrôleur.';

      case 404:
        return 'Route ou échantillon introuvable. Vérifiez les identifiants.';

      case 409:
        return 'Conflit : cet échantillon est déjà associé à une mission.';

      default:
        return `Erreur HTTP ${error.status}. Consultez la console et les logs Spring Boot.`;
    }
  }
}