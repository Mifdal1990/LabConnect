
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, AuthResponse } from '../services/auth.service';

interface ModuleAccueil {
  nom: string;
  description: string;
  route: string;
  categorie: string;
  icone: string;
}

@Component({
  selector: 'app-accueil',
  templateUrl: './accueil.component.html',
  styleUrls: ['./accueil.component.css']
})
export class AccueilComponent implements OnInit {

  utilisateur: AuthResponse | null = null;
  termeRecherche = '';

  // ==========================================
  // TOUS LES MODULES DISPONIBLES
  // ==========================================

  private readonly modules: ModuleAccueil[] = [

    {
      nom: 'Patients',
      description: 'Consulter et gérer les dossiers des patients.',
      route: '/patients',
      categorie: 'Gestion médicale',
      icone: 'patients'
    },

    {
      nom: 'Médecins',
      description: 'Gérer les médecins et leurs informations.',
      route: '/medecins',
      categorie: 'Gestion médicale',
      icone: 'medecins'
    },

    {
      nom: 'Infirmiers',
      description: 'Gérer le personnel infirmier.',
      route: '/infirmiers',
      categorie: 'Gestion médicale',
      icone: 'infirmiers'
    },

    {
      nom: 'Agents de livraison',
      description: 'Gérer les agents responsables des livraisons.',
      route: '/agents-livraison',
      categorie: 'Logistique',
      icone: 'livraison'
    },

    {
      nom: 'Personnel de laboratoire',
      description: 'Gérer les membres du personnel de laboratoire.',
      route: '/personnel-laboratoire',
      categorie: 'Laboratoire',
      icone: 'personnel'
    },

    {
      nom: 'Laboratoires',
      description: 'Créer, consulter et gérer les laboratoires médicaux.',
      route: '/laboratoires',
      categorie: 'Gestion de laboratoire',
      icone: 'laboratoires'
    },

    {
      nom: 'Types de tests',
      description: 'Créer, consulter et gérer les types de tests et leurs instructions de prélèvement.',
      route: '/types-tests',
      categorie: 'Gestion de laboratoire',
      icone: 'types-tests'
    },

    {
      nom: 'Cabinets médicaux',
      description: 'Consulter et gérer les cabinets médicaux.',
      route: '/cabinets-medicaux',
      categorie: 'Gestion médicale',
      icone: 'cabinets'
    },

    {
      nom: 'Demandes d’analyse',
      description: 'Suivre les demandes d’analyses médicales.',
      route: '/demandes-analyse',
      categorie: 'Analyses',
      icone: 'demandes'
    },

    {
      nom: 'Échantillons',
      description: 'Suivre les prélèvements et leur acheminement.',
      route: '/echantillons',
      categorie: 'Laboratoire',
      icone: 'echantillons'
    },

    {
      nom: 'Missions de livraison',
      description: 'Planifier et suivre les missions de livraison.',
      route: '/missions-livraison',
      categorie: 'Logistique',
      icone: 'missions'
    },

    {
      nom: 'Carte des livraisons',
      description: 'Visualiser les échantillons prélevés, les cabinets médicaux, les laboratoires et les itinéraires de livraison.',
      route: '/missions-livraison/carte',
      categorie: 'Logistique',
      icone: 'carte'
    },

    {
      nom: 'Nouvelle mission',
      description: 'Créer une nouvelle mission de livraison.',
      route: '/missions-livraison/nouvelle',
      categorie: 'Logistique',
      icone: 'nouvelle-mission'
    },

    {
      nom: 'Rapports d’analyse',
      description: 'Consulter et gérer les rapports d’analyses.',
      route: '/rapports-analyse',
      categorie: 'Analyses',
      icone: 'rapports'
    },

    {
      nom: 'Résultats d’analyse',
      description: 'Consulter les résultats des analyses médicales.',
      route: '/resultats-analyse',
      categorie: 'Analyses',
      icone: 'resultats'
    },

    {
      nom: 'Espace médecin : rapports',
      description: 'Consulter les rapports et résultats des patients.',
      route: '/medecin-rapports',
      categorie: 'Espace médecin',
      icone: 'rapports'
    }
  ];

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  // ==========================================
  // INITIALISATION
  // ==========================================

  ngOnInit(): void {

    this.utilisateur = this.authService.getCurrentUser();

    if (!this.utilisateur) {
      this.router.navigate(['/login']);
    }
  }

  // ==========================================
  // NORMALISATION DES ROUTES
  // ==========================================

  private normaliserRoute(route: string): string {

    return String(route ?? '')
      .split('?')[0]
      .split('#')[0]
      .replace(/^\/+|\/+$/g, '')
      .toLowerCase();
  }

  // ==========================================
  // MODULES AUTORISÉS SELON LE RÔLE
  // ==========================================

  get modulesAutorises(): ModuleAccueil[] {

    const droits = this.authService.getModulesAutorises();

    if (!droits || droits.length === 0) {
      return [];
    }

    // Normalisation de toutes les autorisations
    const routesAutorisees = droits.map(droit =>
      this.normaliserRoute(droit)
    );

    // CORRECTION :
    // Correspondance exacte entre route et autorisation.
    // Aucun sous-module n'est autorisé automatiquement.

    return this.modules.filter(module => {

      const routeModule = this.normaliserRoute(module.route);

      return routesAutorisees.includes(routeModule);
    });
  }

  // ==========================================
  // RECHERCHE FACULTATIVE DES MODULES
  // ==========================================

  get modulesFiltres(): ModuleAccueil[] {

    const recherche = this.termeRecherche
      .trim()
      .toLocaleLowerCase('fr');

    if (!recherche) {
      return this.modulesAutorises;
    }

    return this.modulesAutorises.filter(module =>
      module.nom.toLocaleLowerCase('fr').includes(recherche) ||
      module.description.toLocaleLowerCase('fr').includes(recherche) ||
      module.categorie.toLocaleLowerCase('fr').includes(recherche)
    );
  }

  // ==========================================
  // MODIFICATION DE LA RECHERCHE
  // ==========================================

  onRechercheChange(event: Event): void {

    const champ = event.target as HTMLInputElement;

    this.termeRecherche = champ.value;
  }

  // ==========================================
  // EFFACER LA RECHERCHE
  // ==========================================

  effacerRecherche(): void {
    this.termeRecherche = '';
  }

  // ==========================================
  // OUVRIR UN MODULE
  // ==========================================

  ouvrirModule(module: ModuleAccueil): void {

    // Vérification supplémentaire avant navigation
    if (!this.authService.peutAccederAuModule(module.route)) {
      return;
    }

    this.router.navigateByUrl(module.route);
  }

  // ==========================================
  // DÉCONNEXION
  // ==========================================

  deconnecter(): void {

    this.authService.logout();

    this.router.navigate(['/login']);
  }

  // ==========================================
  // NOM COMPLET DE L'UTILISATEUR
  // ==========================================

  get nomComplet(): string {

    if (!this.utilisateur) {
      return 'Utilisateur';
    }

    const prenom = this.utilisateur.prenom || '';
    const nom = this.utilisateur.nom || '';

    const nomFormate = `${prenom} ${nom}`.trim();

    return nomFormate ||
      this.utilisateur.email ||
      this.utilisateur.id ||
      'Utilisateur';
  }

  // ==========================================
  // LIBELLÉ DU RÔLE
  // ==========================================

  get roleFormate(): string {

    const role = String(
      this.utilisateur?.role || ''
    ).toUpperCase();

    const roles: Record<string, string> = {

      ADMIN: 'Administrateur',

      MEDECIN: 'Médecin',

      INFIRMIER: 'Infirmier',

      PERSONNEL_LABORATOIRE: 'Personnel de laboratoire',

      AGENT_LIVRAISON: 'Agent de livraison',

      PATIENT: 'Patient'
    };

    return roles[role] || role;
  }

  // ==========================================
  // IDENTIFICATION DES MODULES DANS LA LISTE
  // ==========================================

  trackByRoute(
    index: number,
    module: ModuleAccueil
  ): string {

    return module.route;
  }
}
