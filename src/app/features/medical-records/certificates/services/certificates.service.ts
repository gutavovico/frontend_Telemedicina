import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { CertificadoCreateRequest, CertificadoMedico, CertificadoValidacionPublica } from '../models/certificate.models';

@Injectable({ providedIn: 'root' })
export class CertificatesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/certificados`;

  emitir(payload: CertificadoCreateRequest, idempotencyKey: string): Observable<CertificadoMedico> {
    const headers = new HttpHeaders({ 'Idempotency-Key': idempotencyKey });
    return this.http.post<CertificadoMedico>(this.baseUrl, payload, { headers });
  }

  listar(params: { skip?: number; limit?: number; estado?: string; id_paciente?: number } = {}): Observable<{ items: CertificadoMedico[]; total: number }> {
    let httpParams = new HttpParams().set('skip', String(params.skip ?? 0)).set('limit', String(params.limit ?? 50));
    if (params.estado) httpParams = httpParams.set('estado', params.estado);
    if (params.id_paciente) httpParams = httpParams.set('id_paciente', String(params.id_paciente));
    return this.http.get<{ items: CertificadoMedico[]; total: number }>(this.baseUrl, { params: httpParams });
  }

  misCertificados(params: { skip?: number; limit?: number; estado?: string } = {}): Observable<{ items: CertificadoMedico[]; total: number }> {
    let httpParams = new HttpParams().set('skip', String(params.skip ?? 0)).set('limit', String(params.limit ?? 50));
    if (params.estado) httpParams = httpParams.set('estado', params.estado);
    return this.http.get<{ items: CertificadoMedico[]; total: number }>(`${this.baseUrl}/mios`, { params: httpParams });
  }

  anular(id: number, motivo: string): Observable<CertificadoMedico> {
    return this.http.post<CertificadoMedico>(`${this.baseUrl}/${id}/anular`, { motivo });
  }

  descargarPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/pdf`, { responseType: 'blob' });
  }

  validarPublico(folio: string): Observable<CertificadoValidacionPublica> {
    return this.http.get<CertificadoValidacionPublica>(`${environment.apiUrl}/api/v1/public/certificados/${encodeURIComponent(folio)}/validar`);
  }
}
