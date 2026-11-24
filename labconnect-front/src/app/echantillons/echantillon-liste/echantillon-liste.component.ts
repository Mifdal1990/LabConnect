import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import * as QRCode from 'qrcode';

import {
  Echantillon,
  EchantillonService,
  StatutEchantillon,
  DemandeAnalyseEchantillon
} from '../echantillon.service';

@Component({
  selector: 'app-echantillon-liste',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './echantillon-liste.component.html',
  styleUrl: './echantillon-liste.component.css'
})
export class EchantillonListeComponent implements OnInit {

  echantillons: Echantillon[] = [];
  demandesEnAttente: DemandeAnalyseEchantillon[] = [];

  recherche = '';
  demandeId = '';

  chargement = false;
  chargementDemandes = false;
  creationEnCours = false;

  erreur = '';
  erreurDemandes = '';
  message = '';

  constructor(
    private echantillonService: EchantillonService
  ) {}

  ngOnInit(): void {
    this.chargerEchantillons();
    this.chargerDemandesEnAttente();
  }

  /**
   * Charge uniquement les demandes accessibles
   * à l'utilisateur connecté.
   *
   * Le backend doit appliquer le filtrage :
   * - INFIRMIER : demandes des médecins de son cabinet.
   * - ADMIN : toutes les demandes.
   */
  chargerDemandesEnAttente(): void {
    this.chargementDemandes = true;
    this.erreurDemandes = '';

    this.echantillonService.obtenirDemandesPourCreation().subscribe({
      next: (demandes) => {

        this.demandesEnAttente = (demandes ?? []).filter(
          demande =>
            String(demande.statut ?? '')
              .trim()
              .toUpperCase() === 'EN_ATTENTE'
        );

        if (
          this.demandeId &&
          !this.demandesEnAttente.some(
            demande => demande.id === this.demandeId
          )
        ) {
          this.demandeId = '';
        }

        this.chargementDemandes = false;
      },

      error: (err) => {
        this.chargementDemandes = false;
        this.demandesEnAttente = [];

        this.erreurDemandes =
          err.error?.detail ||
          err.error?.message ||
          `Impossible de charger les demandes (HTTP ${err.status}).`;
      }
    });
  }

  /**
   * Retourne une référence lisible pour l'échantillon.
   */
  afficherIdentifiant(e: Echantillon): string {
    const id = (e.id || '').trim();

    if (/^ECH-\d+$/i.test(id)) {
      return id;
    }

    const code = (e.codeBarreQR || '').trim();

    if (code) {
      return code;
    }

    return 'Échantillon sans référence';
  }

  /**
   * Filtre les échantillons selon la recherche.
   */
  get echantillonsFiltres(): Echantillon[] {
    const terme = this.recherche.trim().toLowerCase();

    if (!terme) {
      return this.echantillons;
    }

    return this.echantillons.filter(e =>
      (e.id || '').toLowerCase().includes(terme) ||
      this.afficherIdentifiant(e).toLowerCase().includes(terme) ||
      (e.codeBarreQR || '').toLowerCase().includes(terme) ||
      (e.demande?.reference || '').toLowerCase().includes(terme) ||
      (e.demande?.id || '').toLowerCase().includes(terme) ||
      (e.statut || '').toLowerCase().includes(terme) ||
      this.libelleStatut(e.statut).toLowerCase().includes(terme)
    );
  }

  /**
   * Nombre d'échantillons en attente de prélèvement.
   */
  get nombreEnAttente(): number {
    return this.echantillons.filter(
      e => e.statut === 'EN_ATTENTE_PRELEVEMENT'
    ).length;
  }

  /**
   * Nombre d'échantillons en transit.
   */
  get nombreEnTransit(): number {
    return this.echantillons.filter(
      e => e.statut === 'EN_TRANSIT'
    ).length;
  }

  /**
   * Nombre d'échantillons reçus au laboratoire.
   */
  get nombreRecus(): number {
    return this.echantillons.filter(
      e => e.statut === 'RECU_LABO'
    ).length;
  }

  /**
   * Charge tous les échantillons depuis le backend.
   */
  chargerEchantillons(): void {
    if (this.chargement) {
      return;
    }

    this.chargement = true;
    this.erreur = '';

    this.echantillonService.obtenirTous().subscribe({
      next: (donnees) => {
        this.echantillons = donnees ?? [];
        this.chargement = false;
      },

      error: (err) => {
        this.chargement = false;

        this.erreur = err.status === 0
          ? 'Impossible de joindre le backend. Vérifie que Spring Boot fonctionne sur le port 8084.'
          : `Erreur lors du chargement des échantillons (HTTP ${err.status}).`;
      }
    });
  }

  /**
   * Crée un échantillon à partir d'une demande accessible.
   */
  creerEchantillon(): void {
    const id = this.demandeId.trim();

    if (!id) {
      this.erreur = 'Sélectionne une demande d’analyse en attente.';
      return;
    }

    const demandeAutorisee = this.demandesEnAttente.some(
      demande => demande.id === id
    );

    if (!demandeAutorisee) {
      this.erreur =
        'Cette demande n’est pas disponible ou n’est plus en attente.';

      this.demandeId = '';
      this.chargerDemandesEnAttente();
      return;
    }

    if (this.creationEnCours) {
      return;
    }

    this.creationEnCours = true;
    this.erreur = '';
    this.erreurDemandes = '';
    this.message = '';

    this.echantillonService.creer(id).subscribe({
      next: (nouveau) => {
        this.creationEnCours = false;
        this.demandeId = '';

        this.message =
          `Échantillon créé. Code : ${nouveau.codeBarreQR || 'généré par le backend'}`;

        this.chargerEchantillons();
        this.chargerDemandesEnAttente();
      },

      error: (err) => {
        this.creationEnCours = false;

        this.erreur =
          err.error?.detail ||
          err.error?.message ||
          `Impossible de créer l’échantillon (HTTP ${err.status}). Vérifie l’identifiant de la demande.`;
      }
    });
  }

  /**
   * Vérifie si le changement de statut est autorisé.
   */
  peutChangerStatut(e: Echantillon): boolean {
    return e.statut === 'EN_ATTENTE_PRELEVEMENT';
  }

  private verifierChangementStatutAutorise(e: Echantillon): boolean {
    if (!this.peutChangerStatut(e)) {
      this.message = '';
      this.erreur =
        'Modification du statut interdite : le statut ne peut être changé que si l’échantillon est en attente de prélèvement.';
      return false;
    }
    return true;
  }

  /**
   * Marque l'échantillon comme prélevé.
   */
  marquerPreleve(e: Echantillon): void {
    if (!this.verifierChangementStatutAutorise(e)) {
      return;
    }
    this.mettreAJourStatut(e, 'PRELEVE');
  }

  /**
   * Place l'échantillon en transit.
   */
  prendreEnCharge(e: Echantillon): void {
    if (!this.verifierChangementStatutAutorise(e)) {
      return;
    }
    this.mettreAJourStatut(e, 'EN_TRANSIT');
  }

  /**
   * Confirme la livraison au laboratoire.
   */
  confirmerLivraison(e: Echantillon): void {
    if (!this.verifierChangementStatutAutorise(e)) {
      return;
    }
    this.executerAction(
      this.echantillonService.livrer(e.id),
      'Livraison confirmée.'
    );
  }

  /**
   * Déclare l'échantillon conforme.
   */
  confirmerConformite(e: Echantillon): void {
    if (!this.verifierChangementStatutAutorise(e)) {
      return;
    }
    this.executerAction(
      this.echantillonService.validerConformite(e.id),
      'Échantillon déclaré conforme.'
    );
  }

  /**
   * Déclare l'échantillon non conforme.
   */
  declarerNonConforme(e: Echantillon): void {
    if (!this.verifierChangementStatutAutorise(e)) {
      return;
    }
    this.executerAction(
      this.echantillonService.declarerNonConforme(e.id),
      'Échantillon déclaré non conforme.'
    );
  }

  /**
   * Modifie le statut d'un échantillon.
   */
  private mettreAJourStatut(
    e: Echantillon,
    statut: StatutEchantillon
  ): void {
    if (!this.verifierChangementStatutAutorise(e)) {
      return;
    }
    this.executerAction(
      this.echantillonService.changerStatut(e.id, statut),
      'Statut de l’échantillon mis à jour.'
    );
  }

  /**
   * Exécute une action puis actualise la liste.
   */
  private executerAction(
    requete: Observable<Echantillon>,
    succes: string
  ): void {
    this.erreur = '';
    this.message = '';

    requete.subscribe({
      next: () => {
        this.message = succes;
        this.chargerEchantillons();
      },

      error: (err) => {
        this.erreur =
          err.error?.detail ||
          err.error?.message ||
          `L’opération a échoué (HTTP ${err.status}). Vérifie la transition de statut autorisée.`;
      }
    });
  }

  /**
   * Génère le QR code et ouvre une page dédiée à l'impression.
   */
  async imprimerEtiquette(e: Echantillon): Promise<void> {
    const code = (e.codeBarreQR || '').trim();

    if (!code) {
      this.erreur =
        'Impossible d’imprimer : aucun code QR n’est disponible.';
      return;
    }

    this.erreur = '';
    this.message = '';

    const fenetre = window.open(
      '',
      '_blank',
      'width=650,height=750'
    );

    if (!fenetre) {
      this.erreur =
        'La fenêtre d’impression a été bloquée. Autorise les fenêtres contextuelles pour cette application.';
      return;
    }

    fenetre.document.open();

    fenetre.document.write(`
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Étiquette d'échantillon</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 24px;
            font-family: Arial, Helvetica, sans-serif;
            color: #202124;
            background: #f3f4f6;
          }

          .zone-impression {
            max-width: 520px;
            margin: 0 auto;
            text-align: center;
          }

          .etiquette {
            width: 80mm;
            min-height: 90mm;
            margin: 0 auto 20px;
            padding: 7mm;
            background: #ffffff;
            border: 1px solid #d1d5db;
            border-radius: 8px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-start;
            overflow-wrap: anywhere;
          }

          h1 {
            margin: 0 0 5mm;
            font-size: 17px;
            text-transform: uppercase;
            letter-spacing: 1px;
          }

          .reference {
            margin: 0 0 4mm;
            font-size: 15px;
            font-weight: bold;
          }

          .qr {
            display: block;
            width: 45mm;
            height: 45mm;
            object-fit: contain;
            margin: 0 auto 4mm;
          }

          .ligne {
            width: 100%;
            margin: 2mm 0;
            font-size: 11px;
            text-align: left;
            line-height: 1.4;
          }

          .ligne strong {
            display: inline-block;
            min-width: 32mm;
          }

          .code {
            margin-top: 2mm;
            font-size: 10px;
            overflow-wrap: anywhere;
          }

          .actions {
            display: flex;
            justify-content: center;
            gap: 10px;
            margin-top: 18px;
          }

          button {
            padding: 10px 18px;
            border: 0;
            border-radius: 6px;
            background: #007acc;
            color: white;
            font-size: 14px;
            cursor: pointer;
          }

          button.fermer {
            background: #4b5563;
          }

          @page {
            size: 80mm 100mm;
            margin: 3mm;
          }

          @media print {
            body {
              padding: 0;
              margin: 0;
              background: white;
            }

            .zone-impression {
              max-width: none;
              margin: 0;
            }

            .etiquette {
              width: 74mm;
              min-height: 90mm;
              margin: 0;
              padding: 4mm;
              border: none;
              border-radius: 0;
              page-break-inside: avoid;
            }

            .actions {
              display: none !important;
            }
          }
        </style>
      </head>

      <body>
        <main class="zone-impression">
          <section class="etiquette" id="etiquette">
            <h1>LabConnect</h1>
            <p class="reference">Étiquette d'échantillon</p>
            <p>Génération du code QR en cours...</p>
          </section>

          <div class="actions">
            <button type="button" onclick="window.print()">
              Imprimer
            </button>

            <button
              type="button"
              class="fermer"
              onclick="window.close()">
              Fermer
            </button>
          </div>
        </main>
      </body>
      </html>
    `);

    fenetre.document.close();

    try {
      const imageQR = await QRCode.toDataURL(code, {
        width: 500,
        margin: 2,
        errorCorrectionLevel: 'H',
        type: 'image/png'
      });

      const referenceDemande =
        e.demande?.reference || e.demande?.id || 'Non renseignée';

      const datePrelevement = e.datePrelevement
        ? String(e.datePrelevement)
        : 'Non renseignée';

      const statut = this.libelleStatut(e.statut);

      const etiquette =
        fenetre.document.getElementById('etiquette');

      if (!etiquette) {
        fenetre.close();
        this.erreur =
          'Impossible de préparer l’étiquette d’impression.';
        return;
      }

      etiquette.innerHTML = `
        <h1>LabConnect</h1>

        <p class="reference">
          ${this.echapperHtml(this.afficherIdentifiant(e))}
        </p>

        <img
          class="qr"
          src="${imageQR}"
          alt="Code QR de l'échantillon">

        <div class="ligne">
          <strong>Demande :</strong>
          ${this.echapperHtml(referenceDemande)}
        </div>

        <div class="ligne">
          <strong>Date prélèvement :</strong>
          ${this.echapperHtml(datePrelevement)}
        </div>

        <div class="ligne">
          <strong>Statut :</strong>
          ${this.echapperHtml(statut)}
        </div>

        <div class="code">
          Code : ${this.echapperHtml(code)}
        </div>
      `;

      fenetre.document.title =
        `Etiquette-${this.echapperHtml(this.afficherIdentifiant(e))}`;

      fenetre.focus();

    } catch {
      fenetre.close();

      this.erreur =
        'La génération du code QR a échoué. Vérifie que la bibliothèque qrcode est installée.';
    }
  }

  /**
   * Protège le contenu affiché dans le document d'impression.
   */
  private echapperHtml(valeur: string): string {
    return String(valeur)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Convertit les statuts techniques en libellés lisibles.
   */
  libelleStatut(statut: StatutEchantillon): string {
    const libelles: Record<StatutEchantillon, string> = {
      EN_ATTENTE_PRELEVEMENT: 'En attente de prélèvement',
      PRELEVE: 'Prélevé',
      EN_TRANSIT: 'En transit',
      RECU_LABO: 'Reçu au laboratoire',
      CONFORME: 'Conforme',
      NON_CONFORME: 'Non conforme'
    };

    return libelles[statut] || statut;
  }
}