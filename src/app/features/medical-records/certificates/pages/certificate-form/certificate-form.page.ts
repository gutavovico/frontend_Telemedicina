import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CertificatesService } from '../../services/certificates.service';
import { Header } from '../../../../../shared/components/header/header';
import { Footer } from '../../../../../shared/components/footer/footer';

@Component({
  selector: 'app-certificate-form',
  standalone: true,
  imports: [CommonModule, Header, Footer, FormsModule, RouterModule],
  template: `
  <app-header *ngIf="!embedded()"></app-header>
  <main class="min-h-[calc(100vh-140px)] bg-[#F0F5FB] py-8 px-4">
    <div class="max-w-3xl mx-auto bg-white rounded-2xl border border-[#E8EDF4] p-6 space-y-4">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-[#293954]">Emitir certificado médico</h1>
          <p class="text-sm text-gray-500">Genera PDF firmado con QR de verificación.</p>
        </div>
        <a routerLink="/admin/certificados" class="text-sm text-[#049CAB] font-semibold">Volver</a>
      </div>
      <div *ngIf="error()" class="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{{error()}}</div>
      <form (ngSubmit)="submit()" class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label class="text-sm">ID Consulta *
          <input type="number" [(ngModel)]="form.id_consulta" name="id_consulta" required class="mt-1 w-full px-3 py-2 border rounded-xl" />
        </label>
        <label class="text-sm">Tipo *
          <select [(ngModel)]="form.tipo" name="tipo" class="mt-1 w-full px-3 py-2 border rounded-xl">
            <option value="REPOSO_MEDICO">Reposo médico</option>
            <option value="BAJA_LABORAL">Baja laboral</option>
            <option value="CONSTANCIA_ATENCION">Constancia de atención</option>
          </select>
        </label>
        <label class="text-sm">Fecha inicio reposo *
          <input type="date" [(ngModel)]="form.fecha_inicio" name="fecha_inicio" required class="mt-1 w-full px-3 py-2 border rounded-xl" />
        </label>
        <label class="text-sm">Días de reposo *
          <input type="number" min="0" [(ngModel)]="form.dias_reposo" name="dias_reposo" required class="mt-1 w-full px-3 py-2 border rounded-xl" />
        </label>
        <label class="text-sm md:col-span-2">Observaciones
          <textarea [(ngModel)]="form.observaciones" name="observaciones" rows="3" class="mt-1 w-full px-3 py-2 border rounded-xl"></textarea>
        </label>
        <div class="md:col-span-2 flex justify-end gap-2">
          <button type="submit" [disabled]="saving()" class="px-5 py-2.5 rounded-xl bg-[#049CAB] text-white font-semibold disabled:opacity-50">{{saving() ? 'Emitiendo...' : 'Emitir certificado'}}</button>
        </div>
      </form>
    </div>
  </main>
  <app-footer *ngIf="!embedded()"></app-footer>`
})
export class CertificateFormPage {
  private readonly service = inject(CertificatesService);
  private readonly router = inject(Router);
  readonly saving = signal(false);
  readonly embedded = signal(this.router.url.startsWith('/admin'));
  readonly error = signal<string | null>(null);
  form: any = { id_consulta: null, tipo: 'REPOSO_MEDICO', fecha_inicio: new Date().toISOString().slice(0,10), dias_reposo: 1, observaciones: '' };

  submit(): void {
    this.error.set(null);
    if (!this.form.id_consulta || !this.form.fecha_inicio) { this.error.set('Completa los campos obligatorios.'); return; }
    this.saving.set(true);
    const key = (crypto?.randomUUID ? crypto.randomUUID() : `cert-${Date.now()}-${Math.random()}`);
    this.service.emitir({
      id_consulta: Number(this.form.id_consulta),
      tipo: this.form.tipo,
      fecha_inicio: this.form.fecha_inicio,
      dias_reposo: Number(this.form.dias_reposo),
      observaciones: this.form.observaciones || null,
    }, key).subscribe({
      next: () => { this.saving.set(false); this.router.navigate(['/admin/certificados']); },
      error: (e) => {
        this.saving.set(false);
        const detail = e?.error?.detail;
        let msg = 'No se pudo emitir el certificado.';
        if (typeof detail === 'string') msg = detail;
        else if (Array.isArray(detail)) msg = detail.map((d: any) => d?.msg || d?.message || JSON.stringify(d)).join(' | ');
        else if (detail && typeof detail === 'object') msg = detail.msg || detail.message || JSON.stringify(detail);
        this.error.set(msg);
      }
    });
  }
}
