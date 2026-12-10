import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CertificatesService } from '../../services/certificates.service';
import { CertificadoMedico } from '../../models/certificate.models';
import { AuthService } from '../../../../../core/services/auth.service';
import { Header } from '../../../../../shared/components/header/header';
import { Footer } from '../../../../../shared/components/footer/footer';

@Component({
  selector: 'app-certificate-list',
  standalone: true,
  imports: [CommonModule, Header, Footer, FormsModule, RouterModule],
  template: `
  <app-header *ngIf="!embedded()"></app-header>
  <main class="min-h-[calc(100vh-140px)] bg-[#F0F5FB] py-8 px-4">
    <div class="max-w-6xl mx-auto space-y-4">
      <div class="bg-white p-6 rounded-2xl border border-[#E8EDF4] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-[#293954]">{{ isPaciente() ? 'Mis Certificados Médicos' : 'Certificados Médicos' }}</h1>
          <p class="text-sm text-gray-500">Emisión, consulta y descarga de certificados digitales.</p>
        </div>
        <a *ngIf="canEmit()" routerLink="/admin/certificados/nuevo" class="px-4 py-2 rounded-xl bg-[#049CAB] text-white text-sm font-semibold">Nuevo certificado</a>
      </div>
      <div *ngIf="feedback()" class="p-3 rounded-xl text-sm" [class.bg-emerald-50]="ok()" [class.text-emerald-700]="ok()" [class.bg-rose-50]="!ok()" [class.text-rose-700]="!ok()">{{feedback()}}</div>
      <div class="bg-white rounded-2xl border border-[#E8EDF4] overflow-auto">
        <table class="min-w-full text-sm">
          <thead class="bg-[#F0F5FB] text-[#293954]"><tr>
            <th class="p-3 text-left">Folio</th><th class="p-3 text-left">Paciente</th><th class="p-3 text-left">Tipo</th><th class="p-3 text-left">Emisión</th><th class="p-3 text-left">Reposo</th><th class="p-3 text-left">Estado</th><th class="p-3 text-left">Acciones</th>
          </tr></thead>
          <tbody>
            <tr *ngFor="let c of items()" class="border-t border-[#E8EDF4]">
              <td class="p-3 font-mono text-xs">{{c.folio}}</td>
              <td class="p-3">{{c.paciente_nombre || '-'}}</td>
              <td class="p-3">{{c.tipo}}</td>
              <td class="p-3">{{c.fecha_emision | date:'short'}}</td>
              <td class="p-3">{{c.fecha_inicio_reposo}} al {{c.fecha_fin_reposo}} ({{c.dias_reposo}}d)</td>
              <td class="p-3"><span class="px-2 py-1 rounded-full text-xs font-bold" [class.bg-emerald-50]="c.estado==='VIGENTE'" [class.text-emerald-700]="c.estado==='VIGENTE'" [class.bg-rose-50]="c.estado!=='VIGENTE'" [class.text-rose-700]="c.estado!=='VIGENTE'">{{c.estado}}</span></td>
              <td class="p-3 flex gap-2 flex-wrap">
                <a [href]="verifyUrl(c)" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100">Verificar</a>
                <button (click)="descargar(c)" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200">PDF</button>
                <button *ngIf="canEmit() && c.estado==='VIGENTE'" (click)="anular(c)" class="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100">Anular</button>
              </td>
            </tr>
            <tr *ngIf="!loading() && items().length===0"><td colspan="7" class="p-6 text-center text-gray-500">No hay certificados.</td></tr>
          </tbody>
        </table>
        <div *ngIf="loading()" class="p-6 text-center text-gray-500">Cargando...</div>
      </div>
    </div>
  </main>
  <app-footer *ngIf="!embedded()"></app-footer>
  `
})
export class CertificateListPage implements OnInit {
  private readonly service = inject(CertificatesService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly items = signal<CertificadoMedico[]>([]);
  readonly loading = signal(false);
  readonly embedded = signal(false);
  readonly feedback = signal<string | null>(null);
  readonly ok = signal(true);

  ngOnInit(): void { this.embedded.set(this.router.url.startsWith('/admin')); this.cargar(); }
  isPaciente(): boolean { return ((this.auth.currentUser() as any)?.role || (this.auth.currentUser() as any)?.rol) === 'PACIENTE'; }
  canEmit(): boolean { return (((this.auth.currentUser() as any)?.role || (this.auth.currentUser() as any)?.rol) === 'MEDICO' || ((this.auth.currentUser() as any)?.role || (this.auth.currentUser() as any)?.rol) === 'ADMIN'); }

  cargar(): void {
    this.loading.set(true);
    const req = this.isPaciente() ? this.service.misCertificados() : this.service.listar();
    req.subscribe({
      next: (r) => { this.items.set(r.items || []); this.loading.set(false); },
      error: (e) => { this.loading.set(false); this.ok.set(false); this.feedback.set(e?.error?.detail || 'No se pudieron cargar certificados.'); }
    });
  }

  descargar(c: CertificadoMedico): void {
    this.service.descargarPdf(c.id_certificado).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob); const a = document.createElement('a');
        a.href = url; a.download = `${c.folio}.pdf`; a.click(); URL.revokeObjectURL(url);
      },
      error: () => { this.ok.set(false); this.feedback.set('No se pudo descargar el PDF.'); }
    });
  }

  anular(c: CertificadoMedico): void {
    const motivo = prompt('Motivo de anulación (obligatorio):');
    if (!motivo || !motivo.trim()) return;
    this.service.anular(c.id_certificado, motivo.trim()).subscribe({
      next: () => { this.ok.set(true); this.feedback.set('Certificado anulado.'); this.cargar(); },
      error: (e) => { this.ok.set(false); this.feedback.set(e?.error?.detail || 'No se pudo anular.'); }
    });
  }

  verifyUrl(c: CertificadoMedico): string {
    return `${window.location.origin}/verificar-certificado/${encodeURIComponent(c.folio)}`;
  }
}
