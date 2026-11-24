import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export type IdType = string | number;

export interface DemandeReference {
  id: IdType;
  reference?: string;
}

export interface TypeTestReference {
  id: IdType;
  code?: string;
  nom?: string;
  libelle?: string;
  intitule?: string;
}

export interface RapportReference {
  id: IdType;
}

export interface ResultatAnalyse {
  id: IdType;
  demande?: DemandeReference | null;
  typeTest?: TypeTestReference | null;
  rapport?: RapportReference | string | null;
  dateResultat?: string | null;
  valeur?: string | null;
  unite?: string | null;
  valeurReferenceMin?: number | null;
  valeurReferenceMax?: number | null;
  interpretation?: string | null;
  commentaire?: string | null;
  anormal?: boolean | null;
  [key: string]: any;
}

export interface ResultatAnalysePayload {
  demande: { id: IdType };
  typeTest: { id: IdType };
  dateResultat: string;
  valeur: string | null;
  unite: string;
  valeurReferenceMin: number | null;
  valeurReferenceMax: number | null;
  interpretation: string;
  commentaire: string;
}

export interface DocumentResultat {
  id: IdType;
  demandeId: IdType;
  nomFichierOriginal: string;
  nomFichier?: string;
  typeMime: string;
  tailleFichier: number;
  dateImportation: string;
  importePar?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ResultatAnalyseService {
  private readonly http = inject(HttpClient);

  private readonly baseUrl =
    `${window.location.protocol}//${window.location.hostname}:8084/api`;

  private readonly apiResultats = `${this.baseUrl}/resultats`;
  private readonly apiDocuments = `${this.baseUrl}/documents-resultats`;

  private extraireListe(reponse: any): ResultatAnalyse[] {
    if (Array.isArray(reponse)) return reponse;
    if (Array.isArray(reponse?.content)) return reponse.content;
    if (Array.isArray(reponse?.data)) return reponse.data;
    if (Array.isArray(reponse?.resultats)) return reponse.resultats;
    if (Array.isArray(reponse?.results)) return reponse.results;
    if (Array.isArray(reponse?.items)) return reponse.items;
    return [];
  }

  getTousLesResultats(): Observable<ResultatAnalyse[]> {
    return this.http.get<any>(this.apiResultats, { withCredentials: true }).pipe(
      map((reponse: any) => {
        const liste = this.extraireListe(reponse);
        return liste.filter((r: any) => r != null && r.id != null);
      })
    );
  }

  creerResultat(resultat: ResultatAnalysePayload): Observable<ResultatAnalyse> {
    return this.http.post<ResultatAnalyse>(this.apiResultats, resultat, {
      withCredentials: true
    });
  }

  modifierResultat(id: IdType, resultat: Partial<ResultatAnalyse>): Observable<ResultatAnalyse> {
    return this.http.put<ResultatAnalyse>(
      `${this.apiResultats}/${encodeURIComponent(String(id))}`,
      resultat,
      { withCredentials: true }
    );
  }

  supprimerResultat(id: IdType): Observable<void> {
    return this.http.delete<void>(
      `${this.apiResultats}/${encodeURIComponent(String(id))}`,
      { withCredentials: true }
    );
  }

  associerAuRapport(resultatId: IdType, rapportId: IdType): Observable<ResultatAnalyse> {
    return this.http.put<ResultatAnalyse>(
      `${this.apiResultats}/${encodeURIComponent(String(resultatId))}/rapport/${encodeURIComponent(String(rapportId))}`,
      {},
      { withCredentials: true }
    );
  }

  obtenirDocumentsPdf(demandeId: IdType): Observable<DocumentResultat[]> {
    return this.http.get<DocumentResultat[]>(
      `${this.apiDocuments}/demande/${encodeURIComponent(String(demandeId))}`,
      { withCredentials: true }
    );
  }

  importerPdf(demandeId: IdType, fichier: File): Observable<DocumentResultat> {
    const formulaire = new FormData();
    formulaire.append('fichier', fichier);

    return this.http.post<DocumentResultat>(
      `${this.apiDocuments}/demande/${encodeURIComponent(String(demandeId))}`,
      formulaire,
      { withCredentials: true }
    );
  }

  consulterPdf(documentId: IdType): Observable<Blob> {
    return this.http.get(
      `${this.apiDocuments}/${encodeURIComponent(String(documentId))}/pdf`,
      { withCredentials: true, responseType: 'blob' }
    );
  }

  telechargerPdf(documentId: IdType): Observable<Blob> {
    return this.http.get(
      `${this.apiDocuments}/${encodeURIComponent(String(documentId))}/telecharger`,
      { withCredentials: true, responseType: 'blob' }
    );
  }

  supprimerPdf(documentId: IdType): Observable<void> {
    return this.http.delete<void>(
      `${this.apiDocuments}/${encodeURIComponent(String(documentId))}`,
      { withCredentials: true }
    );
  }
}