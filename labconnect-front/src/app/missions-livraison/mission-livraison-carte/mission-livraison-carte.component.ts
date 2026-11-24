
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  ViewChild,
  inject
} from '@angular/core';

import { Router } from '@angular/router';

import { CommonModule, isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';

import {
  from,
  of
} from 'rxjs';

import {
  catchError,
  map,
  mergeMap,
  toArray
} from 'rxjs/operators';

interface EtablissementCarte {
  id?: string;
  nom?: string;
  adresse?: string;
  ville?: string;
  telephone?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

interface MedecinCarte {
  cabinetMedical?: EtablissementCarte | null;
}

interface DemandeCarte {
  id?: string;
  medecin?: MedecinCarte | null;
  laboratoire?: EtablissementCarte | null;
}

interface EchantillonCarte {
  id: string;
  codeBarreQR?: string | null;
  statut: string;
  missionLivraisonId?: string | null;
  demande?: DemandeCarte | null;
}

interface ItineraireCarte {
  cle: string;
  cabinet: EtablissementCarte;
  laboratoire: EtablissementCarte;
  echantillons: EchantillonCarte[];
}

interface RouteOSRM {
  routes?: {
    distance: number;
    duration: number;
    geometry: {
      coordinates: [number, number][];
    };
  }[];
}

interface ResultatItineraire {
  itineraire: ItineraireCarte;
  route: RouteOSRM | null;
}

@Component({
  selector: 'app-mission-livraison-carte',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './mission-livraison-carte.component.html',
  styleUrl: './mission-livraison-carte.component.css'
})
export class MissionLivraisonCarteComponent
  implements OnInit, AfterViewInit, OnDestroy {

  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);

  @ViewChild('carteContainer')
  carteContainer?: ElementRef<HTMLDivElement>;

  private leaflet: typeof import('leaflet') | null = null;
  private carte: import('leaflet').Map | null = null;

  private marqueurs: import('leaflet').LayerGroup | null = null;
  private routes: import('leaflet').LayerGroup | null = null;

  private numeroChargement = 0;
  private composantDetruit = false;

  readonly estNavigateur = isPlatformBrowser(this.platformId);

  echantillons: EchantillonCarte[] = [];
  echantillonsAvecGPS: EchantillonCarte[] = [];

  chargement = false;
  chargementCarte = false;

  erreur = '';
  message = '';

  nombreItineraires = 0;
  nombreItinerairesEnErreur = 0;

  derniereActualisation = '';

  private readonly apiBaseUrl = this.construireApiBaseUrl();

  get nombreEchantillons(): number {
    return this.echantillons.length;
  }

  get nombreAvecGPS(): number {
    return this.echantillonsAvecGPS.length;
  }

  get nombreSansGPS(): number {
    return this.nombreEchantillons - this.nombreAvecGPS;
  }

  ngOnInit(): void {
    if (this.estNavigateur) {
      this.chargerEchantillons();
    }
  }

  ngAfterViewInit(): void {
    if (this.estNavigateur) {
      void this.initialiserCarte();
    }
  }

  ngOnDestroy(): void {
    this.composantDetruit = true;
    this.numeroChargement++;

    if (this.carte) {
      this.carte.remove();
      this.carte = null;
    }
  }

  private construireApiBaseUrl(): string {
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      return `https://${window.location.hostname}:8084/api`;
    }

    return 'https://localhost:8084/api';
  }

  actualiser(): void {
    this.chargerEchantillons();
  }

  chargerEchantillons(): void {
    this.chargement = true;
    this.erreur = '';
    this.message = '';

    this.http.get<EchantillonCarte[]>(
      `${this.apiBaseUrl}/echantillons`,
      { withCredentials: true }
    ).subscribe({
      next: (donnees) => {
        this.echantillons = (Array.isArray(donnees) ? donnees : [])
          .filter(e =>
            (e.statut || '').toUpperCase() === 'PRELEVE'
          );

        this.echantillonsAvecGPS = this.echantillons.filter(e =>
          this.possedeCoordonnees(e)
        );

        this.derniereActualisation = new Date().toLocaleString('fr-FR');

        this.chargement = false;

        if (this.carte && this.leaflet) {
          this.afficherDonneesSurCarte();
        }
      },

      error: (err) => {
        console.error('Erreur chargement échantillons :', err);

        this.chargement = false;

        if (err.status === 0) {
          this.erreur =
            'Impossible de contacter le serveur. Vérifiez le backend et la connexion HTTPS.';
        } else if (err.status === 401 || err.status === 403) {
          this.erreur =
            'Accès refusé. Vérifiez votre authentification et vos autorisations.';
        } else {
          this.erreur =
            `Erreur lors du chargement des échantillons (HTTP ${err.status}).`;
        }
      }
    });
  }

  private async initialiserCarte(): Promise<void> {
    if (!this.estNavigateur || !this.carteContainer) {
      return;
    }

    try {
      const L = await import('leaflet');

      if (this.composantDetruit || !this.carteContainer) {
        return;
      }

      this.leaflet = L;

      if (this.carte) {
        this.carte.remove();
      }

      this.carte = L.map(this.carteContainer.nativeElement, {
        zoomControl: true,
        scrollWheelZoom: true
      }).setView([33.5731, -7.5898], 6);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(this.carte);

      this.marqueurs = L.layerGroup().addTo(this.carte);
      this.routes = L.layerGroup().addTo(this.carte);

      setTimeout(() => {
        this.carte?.invalidateSize();

        if (this.echantillons.length > 0) {
          this.afficherDonneesSurCarte();
        }
      }, 200);

    } catch (error) {
      console.error('Erreur initialisation Leaflet :', error);
      this.erreur =
        'Impossible d’initialiser la carte. Vérifiez l’installation de Leaflet.';
    }
  }

  private possedeCoordonnees(e: EchantillonCarte): boolean {
    const cabinet = e.demande?.medecin?.cabinetMedical;
    const laboratoire = e.demande?.laboratoire;

    return this.coordonneesValides(cabinet)
      && this.coordonneesValides(laboratoire);
  }

  private coordonneesValides(
    etablissement?: EtablissementCarte | null
  ): boolean {
    if (!etablissement) {
      return false;
    }

    const lat = Number(etablissement.latitude);
    const lng = Number(etablissement.longitude);

    return Number.isFinite(lat)
      && Number.isFinite(lng)
      && lat >= -90
      && lat <= 90
      && lng >= -180
      && lng <= 180
      && !(lat === 0 && lng === 0);
  }

  private afficherDonneesSurCarte(): void {
    if (!this.leaflet || !this.carte || !this.marqueurs || !this.routes) {
      return;
    }

    const L = this.leaflet;

    this.marqueurs.clearLayers();
    this.routes.clearLayers();

    this.nombreItineraires = 0;
    this.nombreItinerairesEnErreur = 0;

    const itineraires = this.construireItineraires();

    const etablissementsVus = new Set<string>();
    const points: [number, number][] = [];

    for (const itineraire of itineraires) {
      this.ajouterMarqueur(
        itineraire.cabinet,
        'cabinet',
        itineraire.echantillons.length,
        etablissementsVus,
        points
      );

      this.ajouterMarqueur(
        itineraire.laboratoire,
        'laboratoire',
        itineraire.echantillons.length,
        etablissementsVus,
        points
      );
    }

    if (points.length > 0) {
      this.carte.fitBounds(L.latLngBounds(points), {
        padding: [45, 45],
        maxZoom: 13
      });
    }

    this.calculerRoutes(itineraires);
  }

  private construireItineraires(): ItineraireCarte[] {
    const groupes = new Map<string, ItineraireCarte>();

    for (const e of this.echantillonsAvecGPS) {
      const cabinet = e.demande?.medecin?.cabinetMedical;
      const laboratoire = e.demande?.laboratoire;

      if (!cabinet || !laboratoire) {
        continue;
      }

      const cleCabinet = cabinet.id ||
        `${cabinet.latitude}-${cabinet.longitude}`;

      const cleLaboratoire = laboratoire.id ||
        `${laboratoire.latitude}-${laboratoire.longitude}`;

      const cle = `${cleCabinet}_${cleLaboratoire}`;

      if (!groupes.has(cle)) {
        groupes.set(cle, {
          cle,
          cabinet,
          laboratoire,
          echantillons: []
        });
      }

      groupes.get(cle)!.echantillons.push(e);
    }

    return Array.from(groupes.values());
  }

  private ajouterMarqueur(
    etablissement: EtablissementCarte,
    type: 'cabinet' | 'laboratoire',
    nombreEchantillons: number,
    etablissementsVus: Set<string>,
    points: [number, number][]
  ): void {
    if (!this.leaflet || !this.marqueurs) {
      return;
    }

    const L = this.leaflet;

    const lat = Number(etablissement.latitude);
    const lng = Number(etablissement.longitude);

    const cle = `${type}_${etablissement.id || `${lat}_${lng}`}`;

    if (etablissementsVus.has(cle)) {
      return;
    }

    etablissementsVus.add(cle);
    points.push([lat, lng]);

    const couleur = type === 'cabinet' ? '#168bd5' : '#16a36a';
    const lettre = type === 'cabinet' ? 'C' : 'L';

    const icone = L.divIcon({
      className: 'mission-carte-marqueur',
      html: `
        <div style="
          width:34px;
          height:34px;
          border-radius:50%;
          background:${couleur};
          border:3px solid white;
          color:white;
          font-weight:bold;
          font-size:15px;
          display:flex;
          align-items:center;
          justify-content:center;
          box-shadow:0 2px 8px rgba(0,0,0,.45);
        ">${lettre}</div>
      `,
      iconSize: [34, 34],
      iconAnchor: [17, 17]
    });

    const nom = this.echapperHtml(
      etablissement.nom || 'Établissement sans nom'
    );

    const adresse = this.echapperHtml(
      [etablissement.adresse, etablissement.ville]
        .filter(Boolean)
        .join(', ')
    );

    const telephone = this.echapperHtml(
      etablissement.telephone || 'Non renseigné'
    );

    const titre = type === 'cabinet'
      ? 'Cabinet médical'
      : 'Laboratoire';

    L.marker([lat, lng], { icon: icone })
      .bindPopup(`
        <div style="min-width:190px">
          <strong>${titre}</strong>
          <h3>${nom}</h3>
          <p>${adresse || 'Adresse non renseignée'}</p>
          <p>Téléphone : ${telephone}</p>
          <p><strong>${nombreEchantillons} échantillon(s)</strong></p>
        </div>
      `)
      .bindTooltip(nom, {
        direction: 'top',
        offset: [0, -15]
      })
      .addTo(this.marqueurs);
  }

  private calculerRoutes(itineraires: ItineraireCarte[]): void {
    if (!this.leaflet || !this.routes || itineraires.length === 0) {
      this.chargementCarte = false;
      return;
    }

    const numeroActuel = ++this.numeroChargement;

    this.chargementCarte = true;
    this.nombreItineraires = 0;
    this.nombreItinerairesEnErreur = 0;

    from(itineraires).pipe(
      mergeMap(itineraire => {
        const cabinet = itineraire.cabinet;
        const laboratoire = itineraire.laboratoire;

        const url =
          `https://router.project-osrm.org/route/v1/driving/` +
          `${Number(cabinet.longitude)},${Number(cabinet.latitude)};` +
          `${Number(laboratoire.longitude)},${Number(laboratoire.latitude)}` +
          `?overview=full&geometries=geojson`;

        return this.http.get<RouteOSRM>(url).pipe(
          map(route => ({
            itineraire,
            route
          } as ResultatItineraire)),
          catchError(() => of({
            itineraire,
            route: null
          } as ResultatItineraire))
        );
      }, 3),
      toArray()
    ).subscribe({
      next: resultats => {
        if (
          this.composantDetruit ||
          numeroActuel !== this.numeroChargement ||
          !this.leaflet ||
          !this.routes
        ) {
          return;
        }

        for (const resultat of resultats) {
          this.afficherRoute(resultat);
        }

        this.chargementCarte = false;

        this.ajusterCarte();
      },

      error: error => {
        console.error('Erreur calcul itinéraires :', error);
        this.chargementCarte = false;
      }
    });
  }

  /**
   * Affiche l'itinéraire routier.
   * Un clic direct sur la ligne ouvre le formulaire de mission.
   */
  private afficherRoute(resultat: ResultatItineraire): void {

    if (!this.leaflet || !this.routes) {
      return;
    }

    const route = resultat.route?.routes?.[0];

    if (!route || !route.geometry?.coordinates?.length) {
      this.nombreItinerairesEnErreur++;
      return;
    }

    const L = this.leaflet;

    const coordonnees = route.geometry.coordinates.map(
      ([lng, lat]) => [lat, lng] as [number, number]
    );

    const distanceKm = (route.distance / 1000).toFixed(1);
    const dureeMin = Math.round(route.duration / 60);
    const nombre = resultat.itineraire.echantillons.length;

    const ligne = L.polyline(coordonnees, {
      color: '#f0a020',
      weight: 16,
      opacity: 0.85,
      interactive: true,
      bubblingMouseEvents: false
    });

    ligne.bindTooltip(`
      <div style="font-family:Arial,sans-serif">
        <strong>Itinéraire de livraison</strong>
        <p>Distance : ${distanceKm} km</p>
        <p>Durée estimée : ${dureeMin} min</p>
        <p>${nombre} échantillon(s)</p>
        <strong>Cliquer pour créer une mission</strong>
      </div>
    `);

    ligne.on('click', () => {
      console.log(
        '[CARTE] Itinéraire sélectionné :',
        resultat.itineraire
      );

      this.ouvrirNouvelleMission(resultat.itineraire);
    });

    ligne.addTo(this.routes);
    ligne.bringToFront();

    this.nombreItineraires++;
  }

  /**
   * Ouvre le formulaire avec les échantillons disponibles
   * de l'itinéraire sélectionné.
   */
  private ouvrirNouvelleMission(itineraire: ItineraireCarte): void {

    const idsEchantillons = itineraire.echantillons
      .filter(echantillon => {

        const statut = String(echantillon.statut || '')
          .trim()
          .toUpperCase();

        const missionId = echantillon.missionLivraisonId;

        const nonAffecte =
          missionId == null ||
          String(missionId).trim() === '';

        return !!echantillon.id &&
          statut === 'PRELEVE' &&
          nonAffecte;
      })
      .map(echantillon => echantillon.id);

    console.log(
      '[CARTE] Échantillons transmis :',
      idsEchantillons
    );

    if (idsEchantillons.length === 0) {
      this.message =
        'Aucun échantillon PRELEVE non affecté sur cet itinéraire.';
      return;
    }

    this.message = '';
    this.erreur = '';

    const url =
      '/missions-livraison/nouvelle?echantillons=' +
      encodeURIComponent(idsEchantillons.join(','));

    console.log('[CARTE] Navigation :', url);

    this.router.navigateByUrl(url).then(
      navigationReussie => {

        if (navigationReussie) {
          console.log('[CARTE] Navigation réussie.');
        } else {
          this.erreur =
            'Navigation refusée. Vérifiez les autorisations du compte.';

          console.error('[CARTE] Navigation refusée.');
        }

      }
    ).catch(error => {

      this.erreur =
        'Impossible d’ouvrir le formulaire de mission.';

      console.error('[CARTE] Erreur navigation :', error);

    });
  }

  private ajusterCarte(): void {
    if (!this.leaflet || !this.carte || !this.marqueurs || !this.routes) {
      return;
    }

    const L = this.leaflet;

    const groupe = L.featureGroup([
      this.marqueurs,
      this.routes
    ]);

    if (groupe.getLayers().length > 0) {
      const bounds = groupe.getBounds();

      if (bounds.isValid()) {
        this.carte.fitBounds(bounds, {
          padding: [45, 45],
          maxZoom: 13
        });
      }
    }

    this.carte.invalidateSize();
  }

  private echapperHtml(valeur: string): string {
    return valeur.replace(/[&<>"']/g, caractere => {
      const correspondances: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      };

      return correspondances[caractere];
    });
  }

  obtenirCabinet(e: EchantillonCarte): string {
    return e.demande?.medecin?.cabinetMedical?.nom || 'Cabinet non renseigné';
  }

  obtenirLaboratoire(e: EchantillonCarte): string {
    return e.demande?.laboratoire?.nom || 'Laboratoire non renseigné';
  }

  obtenirAdresseCabinet(e: EchantillonCarte): string {
    const cabinet = e.demande?.medecin?.cabinetMedical;

    return [cabinet?.adresse, cabinet?.ville]
      .filter(Boolean)
      .join(', ') || 'Adresse non renseignée';
  }

  obtenirAdresseLaboratoire(e: EchantillonCarte): string {
    const laboratoire = e.demande?.laboratoire;

    return [laboratoire?.adresse, laboratoire?.ville]
      .filter(Boolean)
      .join(', ') || 'Adresse non renseignée';
  }

  possedeGPS(e: EchantillonCarte): boolean {
    return this.possedeCoordonnees(e);
  }

  estDejaAffecte(e: EchantillonCarte): boolean {
    return !!e.missionLivraisonId;
  }

  identifierMission(e: EchantillonCarte): string {
    return e.missionLivraisonId || 'Non affecté';
  }

  ouvrirPosition(e: EchantillonCarte): void {
    const cabinet = e.demande?.medecin?.cabinetMedical;

    if (!this.coordonneesValides(cabinet)) {
      return;
    }

    const lat = Number(cabinet!.latitude);
    const lng = Number(cabinet!.longitude);

    this.carte?.setView([lat, lng], 15);

    if (this.leaflet && this.marqueurs) {
      this.marqueurs.eachLayer(layer => {
        if (
          layer instanceof this.leaflet!.Marker &&
          layer.getLatLng().lat === lat &&
          layer.getLatLng().lng === lng
        ) {
          layer.openPopup();
        }
      });
    }
  }
}
