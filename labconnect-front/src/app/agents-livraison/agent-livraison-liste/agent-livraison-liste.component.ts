import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  AgentLivraison,
  AgentLivraisonService
} from '../agent-livraison.service';

@Component({
  selector: 'app-agent-livraison-liste',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './agent-livraison-liste.component.html',
  styleUrl: './agent-livraison-liste.component.css'
})
export class AgentLivraisonListeComponent implements OnInit {

  agents: AgentLivraison[] = [];
  recherche = '';

  agentForm: AgentLivraison = this.creerFormulaireVide();
  agentSelectionne: AgentLivraison | null = null;

  afficherFormulaire = false;
  afficherDetails = false;
  modeModification = false;
  chargement = false;

  erreur = '';
  erreurEmail = '';
  message = '';

  constructor(
    @Inject(AgentLivraisonService) private agentService: AgentLivraisonService
  ) {}

  ngOnInit(): void {
    this.chargerAgents();
  }

  get agentsFiltres(): AgentLivraison[] {
    const terme = this.recherche.trim().toLowerCase();
    if (!terme) {
      return this.agents;
    }

    return this.agents.filter((agent) => {
      const nomComplet = `${agent.prenom || ''} ${agent.nom || ''}`.toLowerCase();
      const id = (agent.id || '').toLowerCase();
      const email = (agent.email || '').toLowerCase();
      const tel = (agent.telephone || '').toLowerCase();
      const vehicule = (agent.idVehicule || '').toLowerCase();
      const zone = (agent.zoneAffectee || '').toLowerCase();

      return (
        nomComplet.includes(terme) ||
        id.includes(terme) ||
        email.includes(terme) ||
        tel.includes(terme) ||
        vehicule.includes(terme) ||
        zone.includes(terme)
      );
    });
  }

  get totalAgents(): number {
    return this.agents.length;
  }

  get agentsActifsCount(): number {
    return this.agents.filter((a) => !!a.actif).length;
  }

  get agentsInactifsCount(): number {
    return this.agents.filter((a) => !a.actif).length;
  }

  initiales(agent: AgentLivraison): string {
    const p = (agent.prenom || '').trim();
    const n = (agent.nom || '').trim();
    const init = `${p ? p[0] : ''}${n ? n[0] : ''}`.toUpperCase();
    return init || 'AL';
  }

  creerFormulaireVide(): AgentLivraison {
    return {
      id: '',
      nom: '',
      prenom: '',
      email: '',
      telephone: '',
      motDePasseHash: '',
      actif: true,
      role: 'AGENT_LIVRAISON',
      idVehicule: null,
      zoneAffectee: null
    };
  }

  chargerAgents(): void {
    this.chargement = true;
    this.erreur = '';
    this.erreurEmail = '';

    this.agentService.getAgents().subscribe({
      next: (data) => {
        this.agents = data;
        this.chargement = false;
      },
      error: (err) => {
        console.error('Erreur chargement agents :', err);
        this.erreur = this.messageErreur(err);
        this.chargement = false;
      }
    });
  }

  nouveauAgent(): void {
    this.agentForm = this.creerFormulaireVide();
    this.modeModification = false;
    this.afficherFormulaire = true;
    this.erreur = '';
    this.erreurEmail = '';
    this.message = '';
  }

  modifierAgent(agent: AgentLivraison): void {
    this.agentForm = { ...agent, motDePasseHash: '' };
    this.modeModification = true;
    this.afficherFormulaire = true;
    this.erreur = '';
    this.erreurEmail = '';
    this.message = '';
  }

  enregistrerAgent(): void {
    this.erreur = '';
    this.erreurEmail = '';
    this.message = '';

    if (!this.agentForm.nom?.trim()) {
      this.erreur = 'Le nom est obligatoire.';
      return;
    }

    if (!this.agentForm.prenom?.trim()) {
      this.erreur = 'Le prénom est obligatoire.';
      return;
    }

    if (
      !this.modeModification &&
      !this.agentForm.motDePasseHash?.trim()
    ) {
      this.erreur = 'Le mot de passe est obligatoire à la création.';
      return;
    }

    this.chargement = true;

    const donnees: AgentLivraison = {
      ...this.agentForm,
      id: this.modeModification ? this.agentForm.id : '',
      nom: this.agentForm.nom.trim(),
      prenom: this.agentForm.prenom.trim(),
      email: this.agentForm.email?.trim() || '',
      telephone: this.agentForm.telephone?.trim() || '',
      role: 'AGENT_LIVRAISON',
      idVehicule: this.agentForm.idVehicule?.trim() || null,
      zoneAffectee: this.agentForm.zoneAffectee?.trim() || null
    };

    const requete = this.modeModification
      ? this.agentService.modifierAgent(donnees.id, donnees)
      : this.agentService.ajouterAgent(donnees);

    requete.subscribe({
      next: (agentEnregistre) => {
        this.message = this.modeModification
          ? "L'agent a été modifié."
          : `L'agent a été ajouté avec l'identifiant ${agentEnregistre.id}.`;

        this.chargement = false;
        this.afficherFormulaire = false;
        this.erreur = '';
        this.erreurEmail = '';

        this.chargerAgents();
      },
      error: (err) => {
        console.error('Erreur enregistrement agent :', err);
        const msg = this.messageErreur(err, donnees.email);
        this.erreur = msg;
        if (this.estDoublonEmail(err)) {
          this.erreurEmail = msg;
        }
        this.chargement = false;
      }
    });
  }

  changerStatut(agent: AgentLivraison): void {
    this.erreur = '';
    this.erreurEmail = '';

    const requete = agent.actif
      ? this.agentService.desactiverAgent(agent.id)
      : this.agentService.activerAgent(agent.id);

    requete.subscribe({
      next: () => {
        this.message = agent.actif
          ? "L'agent a été désactivé."
          : "L'agent a été activé.";

        this.chargerAgents();
      },
      error: (err) => {
        this.erreur = this.messageErreur(err, agent.email);
      }
    });
  }

  supprimerAgent(agent: AgentLivraison): void {
    if (!window.confirm(
      `Supprimer l'agent ${agent.nom} ${agent.prenom} ?`
    )) {
      return;
    }

    this.erreur = '';
    this.erreurEmail = '';

    this.agentService.supprimerAgent(agent.id).subscribe({
      next: () => {
        this.message = "L'agent a été supprimé.";
        this.chargerAgents();
      },
      error: (err) => {
        this.erreur = this.messageErreur(err, agent.email);
      }
    });
  }

  afficherDetail(agent: AgentLivraison): void {
    this.agentSelectionne = agent;
    this.afficherDetails = true;
  }

  fermerDetails(): void {
    this.afficherDetails = false;
    this.agentSelectionne = null;
  }

  annuler(): void {
    this.afficherFormulaire = false;
    this.agentForm = this.creerFormulaireVide();
    this.erreur = '';
    this.erreurEmail = '';
  }

  private estDoublonEmail(err: any): boolean {
    const brut = [
      err?.error?.message,
      err?.error?.detail,
      err?.error?.error,
      typeof err?.error === 'string' ? err.error : '',
      err?.message
    ]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .join(' ');

    const texteLower = brut.toLowerCase();

    return (
      err?.status === 409 ||
      texteLower.includes('(email)=') ||
      texteLower.includes('clé dupliquée') ||
      texteLower.includes('duplicate key') ||
      texteLower.includes('unique constraint') ||
      texteLower.includes('uk6ldvumu3hqvnmmxy1b6lsxwqy') ||
      (texteLower.includes('email') &&
        (texteLower.includes('existe') || texteLower.includes('duplicate')))
    );
  }

  private messageErreur(err: any, email?: string): string {
    if (err?.status === 0) {
      return 'Serveur inaccessible. Vérifiez que Spring Boot est démarré.';
    }

    if (this.estDoublonEmail(err)) {
      const emailPropre = (email || '').trim();
      return emailPropre
        ? `L'adresse e-mail « ${emailPropre} » est déjà utilisée par un autre compte.`
        : 'Cette adresse e-mail est déjà utilisée par un autre compte.';
    }

    const detail = err?.error?.message ||
      (typeof err?.error === 'string' ? err.error : '');

    if (detail && !detail.includes('could not execute statement')) {
      return `Erreur HTTP ${err?.status || 'inconnue'}. ${detail}`;
    }

    return "Erreur lors de l'enregistrement de l'agent. Veuillez vérifier les informations saisies.";
  }
}