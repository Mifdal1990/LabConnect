import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

import {
  MedecinRapportsService,
  RapportMedecin,
  NotificationMedecin,
  ResultatMedecin,
  DocumentPdfDemande
} from './medecin-rapports.service';

@Component({
  selector: 'app-medecin-rapports',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './medecin-rapports.component.html',
  styleUrl: './medecin-rapports.component.css'
})
export class MedecinRapportsComponent implements OnInit {

  rapports: RapportMedecin[] = [];
  notifications: NotificationMedecin[] = [];

  rapportSelectionne: RapportMedecin | null = null;

  // --- DOCUMENTS PDF DE LA DEMANDE ---
  documentsPdfDemande: DocumentPdfDemande[] = [];
  chargementDocumentsPdf = false;
  erreurDocumentsPdf = '';

  // Aperçu intégré d'un PDF sélectionné
  pdfApercuId: string | null = null;
  pdfApercuTitre = '';
  pdfApercuUrl: SafeResourceUrl | null = null;
  private pdfObjectUrlActif: string | null = null;

  modeImpressionTous = false;

  medecinId = '';

  chargement = false;
  chargementNotifications = false;

  erreur = '';
  message = '';

  constructor(
    private service: MedecinRapportsService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.recupererMedecinConnecte();
  }

  // =====================================================
  // STATISTIQUES
  // =====================================================

  get nombreRapportsRecus(): number {
    return this.rapports.length;
  }

  get nombreRapportsValides(): number {
    return this.rapports.filter(
      rapport => rapport.statut === 'VALIDE'
    ).length;
  }

  get nombreRapportsArchives(): number {
    return this.rapports.filter(
      rapport => rapport.statut === 'ARCHIVE'
    ).length;
  }

  get nombreResultats(): number {
    return this.rapports.reduce(
      (total, rapport) =>
        total + (rapport.resultats?.length ?? 0),
      0
    );
  }

  nombreNotificationsNonLues(): number {
    return this.notifications.filter(
      notification => !notification.lue
    ).length;
  }

  // =====================================================
  // MÉDECIN CONNECTÉ
  // =====================================================

  private recupererMedecinConnecte(): void {

    try {

      const utilisateurStocke =
        sessionStorage.getItem('labconnect_user');

      if (!utilisateurStocke) {
        this.erreur =
          'Aucun médecin connecté. Veuillez vous reconnecter.';
        return;
      }

      const utilisateur = JSON.parse(utilisateurStocke);

      if (
        !utilisateur?.id ||
        utilisateur?.role?.toString().toUpperCase() !== 'MEDECIN'
      ) {
        this.erreur =
          'Cet espace est réservé aux médecins.';
        return;
      }

      this.medecinId = String(utilisateur.id).trim();

      this.chargerDonnees();

    } catch (error) {

      console.error(
        'Erreur récupération médecin connecté :',
        error
      );

      this.erreur =
        'Impossible de récupérer les informations du médecin connecté.';
    }
  }

  // =====================================================
  // CHARGEMENT DES DONNÉES
  // =====================================================

  chargerDonnees(): void {

    if (!this.medecinId) {
      return;
    }

    this.chargement = true;
    this.erreur = '';
    this.message = '';

    this.service.getRapportsDuMedecin(this.medecinId).subscribe({

      next: (rapports) => {

        console.log('Rapports reçus du backend :', rapports);

        this.rapports = Array.isArray(rapports)
          ? rapports
          : [];

        this.chargement = false;

        if (this.rapports.length === 0) {
          this.message =
            'Aucun rapport validé ou archivé disponible pour ce médecin.';
        }
      },

      error: (err) => {

        console.error(
          'Erreur chargement rapports :',
          err
        );

        this.chargement = false;

        this.erreur =
          err?.error?.message ||
          'Impossible de charger les rapports. Vérifiez la connexion HTTPS et le backend.';
      }
    });

    this.chargementNotifications = true;

    this.service
      .getNotificationsDuMedecin(this.medecinId)
      .subscribe({

        next: (notifications) => {

          const liste = Array.isArray(notifications)
            ? notifications
            : [];

          this.notifications = liste.filter(
            notification => !notification.lue
          );

          this.chargementNotifications = false;
        },

        error: (err) => {

          console.error(
            'Erreur chargement notifications :',
            err
          );

          this.notifications = [];
          this.chargementNotifications = false;
        }
      });
  }

  recharger(): void {

    this.fermerRapport();
    this.chargerDonnees();
  }

  // =====================================================
  // CONSULTATION D'UN RAPPORT & DOCUMENTS PDF DE LA DEMANDE
  // =====================================================

  ouvrirRapport(rapport: RapportMedecin): void {

    this.modeImpressionTous = false;
    this.rapportSelectionne = rapport;
    this.fermerApercuPdf();

    const demandeId = rapport.demande?.id;

    if (demandeId) {
      this.chargerDocumentsPdfDeLaDemande(String(demandeId));
    } else {
      this.documentsPdfDemande = [];
      this.erreurDocumentsPdf = '';
    }

    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: 'smooth'
    });
  }

  fermerRapport(): void {

    this.rapportSelectionne = null;
    this.modeImpressionTous = false;
    this.documentsPdfDemande = [];
    this.erreurDocumentsPdf = '';
    this.fermerApercuPdf();
  }

  chargerDocumentsPdfDeLaDemande(demandeId: string): void {

    this.chargementDocumentsPdf = true;
    this.erreurDocumentsPdf = '';
    this.documentsPdfDemande = [];

    this.service.obtenirDocumentsPdfDemande(demandeId).subscribe({

      next: (docs) => {
        this.documentsPdfDemande = Array.isArray(docs) ? docs : [];
        this.chargementDocumentsPdf = false;
      },

      error: (err) => {
        this.documentsPdfDemande = [];
        this.chargementDocumentsPdf = false;

        if (err?.status !== 404) {
          console.error('Erreur chargement PDF demande :', err);
          this.erreurDocumentsPdf =
            err?.error?.message ||
            'Impossible de charger les documents PDF associés à cette demande.';
        }
      }
    });
  }

  nomDocumentPdf(doc: DocumentPdfDemande): string {
    return doc.nomFichierOriginal || doc.nomFichier || `Document-${doc.id}.pdf`;
  }

  afficherPdfDansComposant(doc: DocumentPdfDemande): void {

    this.erreurDocumentsPdf = '';

    this.service.consulterPdf(doc.id).subscribe({

      next: (blob: Blob) => {
        this.libererApercuPdf();

        const pdfBlob =
          blob.type === 'application/pdf'
            ? blob
            : new Blob([blob], { type: 'application/pdf' });

        const objectUrl = window.URL.createObjectURL(pdfBlob);
        this.pdfObjectUrlActif = objectUrl;
        this.pdfApercuId = doc.id;
        this.pdfApercuTitre = this.nomDocumentPdf(doc);
        this.pdfApercuUrl =
          this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl);
      },

      error: (err) => {
        console.error('Erreur affichage PDF :', err);
        this.erreurDocumentsPdf =
          err?.error?.message || 'Impossible d’afficher ce PDF.';
      }
    });
  }

  ouvrirPdfNouvelOnglet(doc: DocumentPdfDemande): void {

    this.erreurDocumentsPdf = '';

    this.service.consulterPdf(doc.id).subscribe({

      next: (blob: Blob) => {
        const pdfBlob =
          blob.type === 'application/pdf'
            ? blob
            : new Blob([blob], { type: 'application/pdf' });

        const url = window.URL.createObjectURL(pdfBlob);
        window.open(url, '_blank');
        setTimeout(() => window.URL.revokeObjectURL(url), 60000);
      },

      error: (err) => {
        console.error('Erreur ouverture PDF :', err);
        this.erreurDocumentsPdf =
          err?.error?.message || 'Impossible d’ouvrir ce PDF.';
      }
    });
  }

  telechargerDocumentPdf(doc: DocumentPdfDemande): void {

    this.erreurDocumentsPdf = '';

    this.service.telechargerPdf(doc.id).subscribe({

      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const lien = document.createElement('a');
        lien.href = url;
        lien.download = this.nomDocumentPdf(doc);
        lien.click();
        window.URL.revokeObjectURL(url);
      },

      error: (err) => {
        console.error('Erreur téléchargement PDF :', err);
        this.erreurDocumentsPdf =
          err?.error?.message || 'Impossible de télécharger ce PDF.';
      }
    });
  }

  fermerApercuPdf(): void {
    this.libererApercuPdf();
    this.pdfApercuId = null;
    this.pdfApercuTitre = '';
    this.pdfApercuUrl = null;
  }

  private libererApercuPdf(): void {
    if (this.pdfObjectUrlActif) {
      window.URL.revokeObjectURL(this.pdfObjectUrlActif);
      this.pdfObjectUrlActif = null;
    }
  }

  // =====================================================
  // NOTIFICATIONS
  // =====================================================

  marquerNotificationLue(
    notification: NotificationMedecin
  ): void {

    if (!notification) {
      return;
    }

    if (notification.lue) {
      this.notifications = this.notifications.filter(
        item => item.id !== notification.id
      );
      return;
    }

    this.service
      .marquerNotificationCommeLue(notification.id)
      .subscribe({

        next: () => {

          this.notifications = this.notifications.filter(
            item => item.id !== notification.id
          );

          this.message =
            'Notification marquée comme lue.';

        },

        error: (err) => {

          console.error(
            'Erreur notification :',
            err
          );

          this.erreur =
            'Impossible de marquer cette notification comme lue.';
        }
      });
  }

  // =====================================================
  // IMPRESSION D'UN RAPPORT
  // =====================================================

  imprimerRapport(
    rapport: RapportMedecin
  ): void {

    this.modeImpressionTous = false;
    this.ouvrirRapport(rapport);

    setTimeout(() => {
      window.print();
    }, 400);
  }

  // =====================================================
  // IMPRESSION DE TOUS LES RAPPORTS
  // =====================================================

  imprimerTousLesResultats(): void {

    if (this.rapports.length === 0) {

      this.erreur = 'Aucun rapport à imprimer.';

      return;
    }

    this.erreur = '';

    this.rapportSelectionne = null;
    this.fermerApercuPdf();
    this.modeImpressionTous = true;

    setTimeout(() => {
      window.print();
    }, 300);
  }

  // =====================================================
  // PATIENT
  // =====================================================

  nomPatient(rapport: RapportMedecin): string {

    const patient = rapport.demande?.patient;

    if (!patient) {
      return 'Patient non renseigné';
    }

    const nomComplet =
      `${patient.prenom ?? ''} ${patient.nom ?? ''}`.trim();

    return nomComplet || 'Patient non renseigné';
  }

  referenceDemande(rapport: RapportMedecin): string {

    return rapport.demande?.reference
      || rapport.demande?.id
      || 'Non renseignée';
  }

  // =====================================================
  // RÉSULTATS
  // =====================================================

  nomTest(resultat: ResultatMedecin): string {

    const test = resultat.typeTest;

    return test?.intitule
      || test?.nom
      || test?.libelle
      || test?.code
      || 'Analyse';
  }

  afficherValeur(
    valeur: string | number | null | undefined
  ): string {

    if (
      valeur === null ||
      valeur === undefined ||
      valeur === ''
    ) {
      return 'Non renseignée';
    }

    return String(valeur);
  }

  afficherReference(resultat: ResultatMedecin): string {

    const minimum = resultat.valeurReferenceMin;
    const maximum = resultat.valeurReferenceMax;

    if (minimum == null && maximum == null) {
      return 'Non renseignée';
    }

    return `${minimum ?? '—'} - ${maximum ?? '—'}`;
  }

  // =====================================================
  // DATES
  // =====================================================

  afficherDate(
    date: string | null | undefined
  ): string {

    if (!date) {
      return 'Non renseignée';
    }

    const valeur = new Date(date);

    if (Number.isNaN(valeur.getTime())) {
      return date;
    }

    return valeur.toLocaleString('fr-FR');
  }

  // =====================================================
  // STATUTS
  // =====================================================

  statutLisible(
    statut: string | null | undefined
  ): string {

    switch (statut?.toUpperCase()) {

      case 'VALIDE':
        return 'Validé';

      case 'ARCHIVE':
        return 'Archivé';

      case 'TERMINE':
        return 'Terminé';

      case 'EN_COURS':
        return 'En cours';

      case 'BROUILLON':
        return 'Brouillon';

      default:
        return statut || 'Non renseigné';
    }
  }

  classeStatut(
    statut: string | null | undefined
  ): string {

    switch (statut?.toUpperCase()) {

      case 'VALIDE':
        return 'valide';

      case 'ARCHIVE':
        return 'archive';

      case 'EN_COURS':
        return 'en-cours';

      case 'BROUILLON':
        return 'brouillon';

      default:
        return 'autre';
    }
  }
}