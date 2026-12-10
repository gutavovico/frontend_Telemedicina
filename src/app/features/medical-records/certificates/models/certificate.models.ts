export interface CertificadoMedico {
  id_certificado: number;
  id_clinica: number;
  id_consulta: number;
  id_paciente: number;
  id_medico_emisor: number;
  id_documento_clinico?: number | null;
  tipo: 'REPOSO_MEDICO' | 'APTITUD' | 'CONSTANCIA' | string;
  fecha_emision: string;
  fecha_inicio_reposo: string;
  fecha_fin_reposo: string;
  dias_reposo: number;
  diagnostico_resumen?: string | null;
  observaciones?: string | null;
  estado: 'VIGENTE' | 'ANULADO' | string;
  motivo_anulacion?: string | null;
  folio: string;
  hash_documento: string;
  pdf_url?: string | null;
  paciente_nombre?: string | null;
  medico_nombre?: string | null;
  matricula_profesional?: string | null;
  entidad?: string | null;
}

export interface CertificadoCreateRequest {
  id_consulta: number;
  tipo: string;
  fecha_inicio: string;
  dias_reposo: number;
  observaciones?: string | null;
}

export interface CertificadoValidacionPublica {
  folio: string;
  estado: string;
  vigente: boolean;
  tipo?: string | null;
  fecha_emision?: string | null;
  fecha_inicio_reposo?: string | null;
  fecha_fin_reposo?: string | null;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
  entidad?: string | null;
  medico_nombre?: string | null;
  nombre_medico?: string | null;
  matricula_profesional?: string | null;
  paciente_enmascarado?: string | null;
  mensaje?: string | null;
}
