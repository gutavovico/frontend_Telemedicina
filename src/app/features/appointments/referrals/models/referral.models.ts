export interface DerivacionMedica {
  id_derivacion: number;
  id_clinica: number;
  id_paciente: number;
  id_medico_origen: number;
  id_consulta_origen: number;
  id_especialidad_destino: number;
  id_medico_destino?: number | null;
  prioridad: 'ALTA' | 'MEDIA' | 'BAJA' | string;
  motivo_clinico: string;
  resumen_hce: string;
  estado: 'PENDIENTE' | 'AGENDADA' | 'ATENDIDA' | 'VENCIDA' | string;
  fecha_creacion: string;
  fecha_vencimiento: string;
  id_cita_destino?: number | null;
  paciente_nombre?: string | null;
  medico_origen_nombre?: string | null;
  especialidad_destino_nombre?: string | null;
}

export interface DerivacionCreateRequest {
  id_consulta_origen: number;
  id_especialidad_destino: number;
  id_medico_destino?: number | null;
  prioridad: 'ALTA' | 'MEDIA' | 'BAJA';
  motivo_clinico: string;
  resumen_hce: string;
}
