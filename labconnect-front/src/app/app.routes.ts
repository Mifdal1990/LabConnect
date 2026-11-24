
import { Routes } from '@angular/router';

import { MedecinRapportsComponent } from './medecin-rapports/medecin-rapports.component';
import { AccueilComponent } from './accueil/accueil.component';
import { PatientListeComponent } from './patients/patient-liste/patient-liste.component';
import { MedecinListeComponent } from './medecins/medecin-liste/medecin-liste.component';
import { InfirmierListeComponent } from './infirmiers/infirmier-liste/infirmier-liste.component';
import { AgentLivraisonListeComponent } from './agents-livraison/agent-livraison-liste/agent-livraison-liste.component';
import { DemandeAnalyseListeComponent } from './demandes-analyse/demande-analyse-liste/demande-analyse-liste.component';
import { EchantillonListeComponent } from './echantillons/echantillon-liste/echantillon-liste.component';
import { CabinetsMedicauxComponent } from './cabinets-medicaux/cabinets-medicaux.component';
import { PersonnelLaboratoireComponent } from './personnel-laboratoire/personnel-laboratoire.component';
import { LaboratoiresComponent } from './laboratoires/laboratoires.component';

import { MissionLivraisonCarteComponent } from './missions-livraison/mission-livraison-carte/mission-livraison-carte.component';
import { TypeTestListeComponent } from './types-tests/type-test-liste/type-test-liste.component';
import { LoginComponent } from './login/login.component';
import { roleGuard } from './guards/role.guard';

const tousLesRoles = [
  'ADMIN',
  'MEDECIN',
  'INFIRMIER',
  'PERSONNEL_LABORATOIRE',
  'AGENT_LIVRAISON',
  'PATIENT'
];

export const routes: Routes = [

  // CONNEXION
  {
    path: 'login',
    component: LoginComponent
  },

  // ACCUEIL
  {
    path: 'accueil',
    component: AccueilComponent,
    canActivate: [roleGuard],
    data: { roles: tousLesRoles }
  },

  // PATIENTS
  {
    path: 'patients',
    component: PatientListeComponent,
    canActivate: [roleGuard],
    data: { roles: ['ADMIN', 'MEDECIN', 'INFIRMIER'] }
  },

  // MEDECINS
  {
    path: 'medecins',
    component: MedecinListeComponent,
    canActivate: [roleGuard],
    data: { roles: ['ADMIN'] }
  },

  // INFIRMIERS
  {
    path: 'infirmiers',
    component: InfirmierListeComponent,
    canActivate: [roleGuard],
    data: { roles: ['ADMIN', 'MEDECIN'] }
  },

  // AGENTS DE LIVRAISON
  {
    path: 'agents-livraison',
    component: AgentLivraisonListeComponent,
    canActivate: [roleGuard],
    data: { roles: ['ADMIN'] }
  },

  // PERSONNEL LABORATOIRE
  {
    path: 'personnel-laboratoire',
    component: PersonnelLaboratoireComponent,
    canActivate: [roleGuard],
    data: { roles: ['ADMIN', 'PERSONNEL_LABORATOIRE'] }
  },

  // GESTION DES LABORATOIRES
  {
    path: 'laboratoires',
    component: LaboratoiresComponent,
    canActivate: [roleGuard],
    data: { roles: ['ADMIN'] }
  },

  // DEMANDES D'ANALYSE
  {
    path: 'demandes-analyse',
    component: DemandeAnalyseListeComponent,
    canActivate: [roleGuard],
    data: {
      roles: [
        'ADMIN',
        'MEDECIN',
        'INFIRMIER'
      ]
    }
  },

  // ECHANTILLONS
  {
    path: 'echantillons',
    component: EchantillonListeComponent,
    canActivate: [roleGuard],
    data: {
      roles: [
        'ADMIN',
        'INFIRMIER',
        'AGENT_LIVRAISON',
        'PERSONNEL_LABORATOIRE'
      ]
    }
  },

  // CABINETS MEDICAUX
  {
    path: 'cabinets-medicaux',
    component: CabinetsMedicauxComponent,
    canActivate: [roleGuard],
    data: { roles: ['ADMIN'] }
  },

  // CARTE DES LIVRAISONS
  {
    path: 'missions-livraison/carte',
    component: MissionLivraisonCarteComponent,
    canActivate: [roleGuard],
    data: {
      roles: [ 'AGENT_LIVRAISON']
    }
  },

  // LISTE DES MISSIONS DE LIVRAISON
  {
    path: 'missions-livraison',
    loadComponent: () =>
      import('./missions-livraison/mission-livraison-liste/mission-livraison-liste.component')
        .then(m => m.MissionLivraisonListeComponent),
    canActivate: [roleGuard],
    data: {
      roles: ['ADMIN', 'AGENT_LIVRAISON','PERSONNEL_LABORATOIRE']
    }
  },

  // ESPACE MEDECIN : RESULTATS ET RAPPORTS
  {
    path: 'medecin-rapports',
    component: MedecinRapportsComponent,
    canActivate: [roleGuard],
    data: {
      roles: ['MEDECIN']
    }
  },

  // CREATION D'UNE MISSION
  {
    path: 'missions-livraison/nouvelle',
    loadComponent: () =>
      import('./missions-livraison/mission-livraison-form/mission-livraison-form.component')
        .then(m => m.MissionLivraisonFormComponent),
    canActivate: [roleGuard],
    data: {
      roles: ['ADMIN', 'AGENT_LIVRAISON']
    }
  },

  // SCANNER QR CODE DES ECHANTILLONS
  {
    path: 'missions-livraison/scan/:missionId',
    loadComponent: () =>
      import('./missions-livraison/mission-livraison-scan/mission-livraison-scan.component')
        .then(m => m.MissionLivraisonScanComponent),
    canActivate: [roleGuard],
    data: {
      roles: ['ADMIN', 'AGENT_LIVRAISON']
    }
  },

  // RAPPORTS D'ANALYSE
  {
    path: 'rapports-analyse',
    loadComponent: () =>
      import('./rapports-analyse/rapports-analyse.component')
        .then(m => m.RapportsAnalyseComponent),
    canActivate: [roleGuard],
    data: {
      roles: ['ADMIN', 'PERSONNEL_LABORATOIRE']
    }
  },

  // RESULTATS D'ANALYSE
  {
    path: 'resultats-analyse',
    loadComponent: () =>
      import('./resultats-analyse/resultats-analyse.component')
        .then(m => m.ResultatsAnalyseComponent),
    canActivate: [roleGuard],
    data: {
      roles: [
        'ADMIN',
        'PERSONNEL_LABORATOIRE'
      ]
    }
  },
  // GESTION DES TYPES DE TESTS
{
  path: 'types-tests',
  component: TypeTestListeComponent,
  canActivate: [roleGuard],
  data: {
    roles: ['ADMIN']
  }
},

  // REDIRECTION PAR DEFAUT
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  // ROUTE INCONNUE
  {
    path: '**',
    redirectTo: 'login'
  }

];
