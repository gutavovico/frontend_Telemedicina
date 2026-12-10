import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Header } from '../../../../../shared/components/header/header';
import { Footer } from '../../../../../shared/components/footer/footer';
import { CertificatesService } from '../../services/certificates.service';
import { CertificadoValidacionPublica } from '../../models/certificate.models';

@Component({
  selector: 'app-certificate-verify-public',
  standalone: true,
  imports: [CommonModule, RouterModule, Header, Footer],
  template: `
  <app-header></app-header>
  <main class="min-h-[calc(100vh-140px)] bg-[#F0F5FB] py-8 px-4">
    <div class="max-w-2xl mx-auto bg-white rounded-2xl border border-[#E8EDF4] p-6 space-y-4">
      <div class="text-center">
        <h1 class="text-2xl font-bold text-[#293954]">Verificación de certificado médico</h1>
        <p class="text-sm text-gray-500">Consulta pública de autenticidad. No muestra diagnóstico.</p>
      </div>
      <div *ngIf="loading()" class="text-center text-gray-500 py-6">Validando...</div>
      <div *ngIf="!loading() && result() as r" class="space-y-3">
        <div class="p-4 rounded-xl border" [class.bg-emerald-50]="r.vigente" [class.border-emerald-200]="r.vigente" [class.bg-rose-50]="!r.vigente" [class.border-rose-200]="!r.vigente">
          <p class="font-bold" [class.text-emerald-700]="r.vigente" [class.text-rose-700]="!r.vigente">{{r.vigente ? 'Certificado vigente' : 'Certificado no vigente'}} ({{r.estado}})</p>
          <p *ngIf="r.mensaje" class="text-sm mt-1">{{r.mensaje}}</p>
        </div>
        <dl class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div class="p-3 bg-[#F0F5FB] rounded-xl"><dt class="text-xs text-gray-500">Folio</dt><dd class="font-mono font-semibold">{{r.folio}}</dd></div>
          <div class="p-3 bg-[#F0F5FB] rounded-xl"><dt class="text-xs text-gray-500">Entidad</dt><dd class="font-semibold">{{r.entidad || 'No especificada'}}</dd></div>
          <div class="p-3 bg-[#F0F5FB] rounded-xl"><dt class="text-xs text-gray-500">Médico</dt><dd class="font-semibold">{{r.nombre_medico || r.medico_nombre || 'No especificado'}}</dd></div>
          <div class="p-3 bg-[#F0F5FB] rounded-xl"><dt class="text-xs text-gray-500">Matrícula</dt><dd class="font-semibold">{{r.matricula_profesional || 'No especificada'}}</dd></div>
          <div class="p-3 bg-[#F0F5FB] rounded-xl"><dt class="text-xs text-gray-500">Paciente</dt><dd class="font-semibold">{{r.paciente_enmascarado || '-'}}</dd></div>
          <div class="p-3 bg-[#F0F5FB] rounded-xl"><dt class="text-xs text-gray-500">Periodo reposo</dt><dd class="font-semibold">{{(r.fecha_inicio || r.fecha_inicio_reposo) || '-'}} al {{(r.fecha_fin || r.fecha_fin_reposo) || '-'}}</dd></div>
        </dl>
      </div>
    </div>
  </main>
  <app-footer></app-footer>`
})
export class CertificateVerifyPublicPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(CertificatesService);
  readonly loading = signal(true);
  readonly result = signal<CertificadoValidacionPublica | null>(null);

  ngOnInit(): void {
    const folio = this.route.snapshot.paramMap.get('folio') || '';
    this.service.validarPublico(folio).subscribe({
      next: (r) => { this.result.set(r); this.loading.set(false); },
      error: () => { this.result.set({ folio, estado: 'ERROR', vigente: false, mensaje: 'No se pudo validar el certificado.' }); this.loading.set(false); }
    });
  }
}
