import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface EntradaSala { id: number; id_cita: number; paciente: string; hora: string | null;
  resultado: Record<string, string>; ingreso_en: string; }
export interface ResultadoRppg { lpm: number | null; rpm: number | null; calidad: number; registrado: boolean; mensaje: string | null; }
export interface ConsultaAsincrona { id: number; descripcion: string; prioridad: 'ALTA' | 'MEDIA' | 'BAJA';
  puntaje_ia: number; estado: string; respuesta: string | null; plazo: string; vencida: boolean; }
export interface Riesgo { id_cita: number; probabilidad: number; nivel: 'ALTO' | 'MEDIO' | 'BAJO';
  factores: Record<string, number>; accion: string | null; }
export interface Alerta { id: number; codigo_cie: string; semana: string; casos: number; umbral: number; estado: string; }
export interface Verificacion { id: number; id_paciente: number; similitud: number | null; intentos: number; estado: string; }
export interface ConsentimientoResumen { id: number; tipo: string; version: number; estado: string; firmado_en: string; }

/** Cliente HTTP de los CU37-CU48 (el interceptor agrega el token y el tenant). */
@Injectable({ providedIn: 'root' })
export class Sprint5Service {
  private readonly http = inject(HttpClient);
  private get api(): string { return `${environment.apiUrl}/api/v1`; }

  // CU37
  publicarPlantilla(tipo: string, texto: string) { return this.http.post(`${this.api}/consentimientos/plantillas`, { tipo, texto }); }
  plantillaVigente(tipo = 'TELECONSULTA') { return this.http.get<{ id: number; version: number; texto: string }>(`${this.api}/consentimientos/plantilla-vigente`, { params: { tipo } }); }
  consentimientosPaciente(id: number) { return this.http.get<ConsentimientoResumen[]>(`${this.api}/consentimientos/paciente/${id}`); }
  // CU38
  salaEspera() { return this.http.get<EntradaSala[]>(`${this.api}/sala-espera`); }
  admitir(id: number) { return this.http.post<{ estado: string; sala: string }>(`${this.api}/sala-espera/${id}/admitir`, {}); }
  // CU39
  pendientesIdentidad() { return this.http.get<Verificacion[]>(`${this.api}/identidad/revision`); }
  revisarIdentidad(id: number, decision: 'aprobar' | 'rechazar') { return this.http.post(`${this.api}/identidad/${id}/${decision}`, {}); }
  // CU40
  medirRppg(idCita: number, fps: number, rgb: number[][]) { return this.http.post<ResultadoRppg>(`${this.api}/exploracion/rppg`, { id_cita: idCita, fps, rgb }); }
  // CU41
  guardarCaptura(idCita: number, imagenPng: string, nota?: string) { return this.http.post<{ id: number }>(`${this.api}/teleconsulta/${idCita}/capturas`, { imagen_png: imagenPng, nota }); }
  // CU42 / CU44
  movilidad(idPaciente: number) { return this.http.get<{ articulacion: string; angulo_max: number; medido_en: string }[]>(`${this.api}/exploracion/movilidad/${idPaciente}`); }
  tos(idPaciente: number) { return this.http.get<{ clase: string; confianza: number; episodios: number; creado_en: string }[]>(`${this.api}/analisis-tos/${idPaciente}`); }
  // CU43
  bandejaAsincrona() { return this.http.get<ConsultaAsincrona[]>(`${this.api}/consultas-asincronas`); }
  responder(id: number, respuesta: string) { return this.http.post(`${this.api}/consultas-asincronas/${id}/responder`, { respuesta }); }
  // CU46
  calcularRiesgos(fecha?: string) { return this.http.post<Riesgo[]>(`${this.api}/inasistencias/calcular`, {}, { params: fecha ? new HttpParams().set('fecha', fecha) : undefined }); }
  riesgos(nivel?: string) { return this.http.get<Riesgo[]>(`${this.api}/inasistencias`, { params: nivel ? { nivel } : {} }); }
  actuarRiesgo(idCita: number, accion: 'recordatorio' | 'reasignar') { return this.http.post<{ accion: string }>(`${this.api}/inasistencias/${idCita}/${accion}`, {}); }
  // CU47
  detectarBrotes() { return this.http.post<{ alertas_nuevas: unknown[] }>(`${this.api}/epidemiologia/detectar`, {}); }
  alertas() { return this.http.get<Alerta[]>(`${this.api}/epidemiologia/alertas`); }
  atenderAlerta(id: number) { return this.http.post(`${this.api}/epidemiologia/alertas/${id}/atender`, {}); }
  // CU48
  exportarFhir(idPaciente: number): Observable<object> { return this.http.get<object>(`${this.api}/fhir/exportar/${idPaciente}`); }
  importarFhir(institucion: string, bundle: object) { return this.http.post<{ recursos: Record<string, number> }>(`${this.api}/fhir/importar`, { institucion, bundle }); }
}

/** Mensaje legible de un error HTTP del backend. */
export function mensajeError(e: { error?: { detail?: unknown } }): string {
  const d = e?.error?.detail;
  if (typeof d === 'string') return d;
  if (d && typeof d === 'object' && 'mensaje' in d) return String((d as { mensaje: string }).mensaje);
  return 'No se pudo completar la operación';
}
