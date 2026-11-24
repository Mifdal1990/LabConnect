import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { getApiBaseUrl } from '../config/api.config';

export interface ResultatMedecin {
  id: string;
  dateResultat?: string | null;
  valeur?: string | number | null;
  unite?: string | null;
  valeurReferenceMin?: number | null;
  valeurReferenceMax?: number | null;
  interpretation?: string | null;
  commentaire?: string | null;
  anormal?: boolean | null;

  typeTest?: {
    id?: string;
    code?: string;
    nom?: string;
    libelle?: string;
    intitule?: string;
  } | null;
}

export interface RapportMedecin {
  id: string;
  dateCreation?: string | null;
  statut?: string | null;
  conclusion?: string | null;
  commentaire?: string | null;

  demande?: {
    id?: string;
    reference?: string;
    dateCreation?: string;

    patient?: {
      id?: string;
      nom?: string;
      prenom?: string;
    } | null;

    medecin?: {
      id?: string;
      nom?: string;
      prenom?: string;
    } | null;
  } | null;

  resultats?: ResultatMedecin[];
}

export interface NotificationMedecin {
  id: string;
  titre: string;
  message: string;
  dateCreation: string;
  lue: boolean;

  demande?: {
    id?: string;
    reference?: string;
  } | null;
}

export interface DocumentPdfDemande {
  id: string;
  demandeId?: string;
  nomFichierOriginal?: string;
  nomFichier?: string;
  typeMime?: string;
  tailleFichier?: number;
  dateImportation?: string;
  importePar?: string;
}

@Injectable({
  providedIn: 'root'
})
export class MedecinRapportsService {

  private readonly apiBaseUrl = getApiBaseUrl();

  private readonly rapportsUrl =
    `${this.apiBaseUrl}/rapports`;

  private readonly notificationsUrl =
    `${this.apiBaseUrl}/notifications`;

  private readonly documentsResultatsUrl =
    `${this.apiBaseUrl}/documents-resultats`;

  private readonly options = {
    withCredentials: true
  };

  constructor(
    private http: HttpClient
  ) {}

  getRapportsDuMedecin(
    medecinId: string
  ): Observable<RapportMedecin[]> {

    return this.http.get<RapportMedecin[]>(
      `${this.rapportsUrl}/medecin/${encodeURIComponent(medecinId)}`,
      this.options
    );
  }

  getNotificationsDuMedecin(
    medecinId: string
  ): Observable<NotificationMedecin[]> {

    return this.http.get<NotificationMedecin[]>(
      `${this.notificationsUrl}/medecin/${encodeURIComponent(medecinId)}`,
      this.options
    );
  }

  marquerNotificationCommeLue(
    id: string
  ): Observable<unknown> {

    return this.http.patch(
      `${this.notificationsUrl}/${encodeURIComponent(id)}/lue`,
      {},
      this.options
    );
  }

  obtenirDocumentsPdfDemande(
    demandeId: string
  ): Observable<DocumentPdfDemande[]> {

    return this.http.get<DocumentPdfDemande[]>(
      `${this.documentsResultatsUrl}/demande/${encodeURIComponent(demandeId)}`,
      this.options
    );
  }

  consulterPdf(
    documentId: string
  ): Observable<Blob> {

    return this.http.get(
      `${this.documentsResultatsUrl}/${encodeURIComponent(documentId)}/pdf`,
      {
        ...this.options,
        responseType: 'blob'
      }
    );
  }

  telechargerPdf(
    documentId: string
  ): Observable<Blob> {

    return this.http.get(
      `${this.documentsResultatsUrl}/${encodeURIComponent(documentId)}/telecharger`,
      {
        ...this.options,
        responseType: 'blob'
      }
    );
  }
}