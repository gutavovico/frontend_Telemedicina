import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { DerivacionCreateRequest, DerivacionMedica } from '../models/referral.models';

@Injectable({ providedIn: 'root' })
export class ReferralsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/derivaciones`;

  crear(payload: DerivacionCreateRequest): Observable<DerivacionMedica> {
    return this.http.post<DerivacionMedica>(this.baseUrl, payload);
  }

  listar(params: { skip?: number; limit?: number; estado?: string } = {}): Observable<{ items: DerivacionMedica[]; total: number }> {
    let httpParams = new HttpParams().set('skip', String(params.skip ?? 0)).set('limit', String(params.limit ?? 50));
    if (params.estado) httpParams = httpParams.set('estado', params.estado);
    return this.http.get<{ items: DerivacionMedica[]; total: number }>(this.baseUrl, { params: httpParams });
  }

  mias(params: { skip?: number; limit?: number; estado?: string } = {}): Observable<{ items: DerivacionMedica[]; total: number }> {
    let httpParams = new HttpParams().set('skip', String(params.skip ?? 0)).set('limit', String(params.limit ?? 50));
    if (params.estado) httpParams = httpParams.set('estado', params.estado);
    return this.http.get<{ items: DerivacionMedica[]; total: number }>(`${this.baseUrl}/mias`, { params: httpParams });
  }

  cambiarEstado(id: number, estado: string): Observable<DerivacionMedica> {
    return this.http.patch<DerivacionMedica>(`${this.baseUrl}/${id}/estado`, { estado });
  }
}
