
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { getApiBaseUrl } from '../config/api.config';

export interface TypeTest {
  id: string;
  code: string;
  intitule: string;
  description: string | null;
  delaiExecutionHeures: number | null;
  instructionsPrelevement: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class TypeTestService {

  private http = inject(HttpClient);

  // URL dynamique selon le poste utilisé
  // Local : https://localhost:8084/api/types-tests
  // Réseau : https://192.168.100.45:8084/api/types-tests
  private apiUrl = `${getApiBaseUrl()}/types-tests`;

  getTousLesTypesTests(): Observable<TypeTest[]> {
    return this.http.get<TypeTest[]>(this.apiUrl, {
      withCredentials: true
    });
  }

  getTypeTestParId(id: string): Observable<TypeTest> {
    return this.http.get<TypeTest>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }

  getTypeTestParCode(code: string): Observable<TypeTest> {
    return this.http.get<TypeTest>(
      `${this.apiUrl}/code/${encodeURIComponent(code)}`,
      { withCredentials: true }
    );
  }

  creerTypeTest(typeTest: TypeTest): Observable<TypeTest> {
    return this.http.post<TypeTest>(
      this.apiUrl,
      typeTest,
      { withCredentials: true }
    );
  }

  modifierTypeTest(
    id: string,
    typeTest: TypeTest
  ): Observable<TypeTest> {
    return this.http.put<TypeTest>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      typeTest,
      { withCredentials: true }
    );
  }

  supprimerTypeTest(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      { withCredentials: true }
    );
  }
}
