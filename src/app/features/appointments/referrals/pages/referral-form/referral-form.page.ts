import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ReferralsService } from '../../services/referrals.service';
import { Header } from '../../../../../shared/components/header/header';
import { Footer } from '../../../../../shared/components/footer/footer';

@Component({
  selector: 'app-referral-form',
  standalone: true,
  imports: [CommonModule, Header, Footer, FormsModule, RouterModule],
  template: `
  <app-header *ngIf="!embedded()"></app-header>
  <main class="min-h-[calc(100vh-140px)] bg-[#F0F5FB] py-8 px-4">
    <div class="max-w-3xl mx-auto bg-white rounded-2xl border border-[#E8EDF4] p-6 space-y-4">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-[#293954]">Nueva derivación / interconsulta</h1>
          <p class="text-sm text-gray-500">Deriva al paciente a una especialidad destino.</p>
        </div>
        <a routerLink="/admin/derivaciones" class="text-sm text-[#049CAB] font-semibold">Volver</a>
      </div>
      <div *ngIf="error()" class="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{{error()}}</div>
      <form (ngSubmit)="submit()" class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label class="text-sm">ID Consulta origen *
          <input type="number" [(ngModel)]="form.id_consulta_origen" name="id_consulta_origen" required class="mt-1 w-full px-3 py-2 border rounded-xl" />
        </label>
        <label class="text-sm">ID Especialidad destino *
          <input type="number" [(ngModel)]="form.id_especialidad_destino" name="id_especialidad_destino" required class="mt-1 w-full px-3 py-2 border rounded-xl" />
        </label>
        <label class="text-sm">ID Médico destino (opcional)
          <input type="number" [(ngModel)]="form.id_medico_destino" name="id_medico_destino" class="mt-1 w-full px-3 py-2 border rounded-xl" />
        </label>
        <label class="text-sm">Prioridad *
          <select [(ngModel)]="form.prioridad" name="prioridad" class="mt-1 w-full px-3 py-2 border rounded-xl">
            <option value="ALTA">Alta</option><option value="MEDIA">Media</option><option value="BAJA">Baja</option>
          </select>
        </label>
        <label class="text-sm md:col-span-2">Motivo clínico *
          <textarea [(ngModel)]="form.motivo_clinico" name="motivo_clinico" rows="3" required class="mt-1 w-full px-3 py-2 border rounded-xl"></textarea>
        </label>
        <label class="text-sm md:col-span-2">Resumen HCE *
          <textarea [(ngModel)]="form.resumen_hce" name="resumen_hce" rows="3" required class="mt-1 w-full px-3 py-2 border rounded-xl"></textarea>
        </label>
        <div class="md:col-span-2 flex justify-end">
          <button type="submit" [disabled]="saving()" class="px-5 py-2.5 rounded-xl bg-[#049CAB] text-white font-semibold disabled:opacity-50">{{saving() ? 'Guardando...' : 'Crear derivación'}}</button>
        </div>
      </form>
    </div>
  </main>
  <app-footer *ngIf="!embedded()"></app-footer>`
})
export class ReferralFormPage {
  private readonly service = inject(ReferralsService);
  private readonly router = inject(Router);
  readonly saving = signal(false);
  readonly embedded = signal(this.router.url.startsWith('/admin'));
  readonly error = signal<string | null>(null);
  form: any = { id_consulta_origen: null, id_especialidad_destino: null, id_medico_destino: null, prioridad: 'MEDIA', motivo_clinico: '', resumen_hce: '' };

  submit(): void {
    this.error.set(null);
    if (!this.form.id_consulta_origen || !this.form.id_especialidad_destino || !this.form.motivo_clinico || !this.form.resumen_hce) {
      this.error.set('Completa los campos obligatorios.'); return;
    }
    this.saving.set(true);
    this.service.crear({
      id_consulta_origen: Number(this.form.id_consulta_origen),
      id_especialidad_destino: Number(this.form.id_especialidad_destino),
      id_medico_destino: this.form.id_medico_destino ? Number(this.form.id_medico_destino) : null,
      prioridad: this.form.prioridad,
      motivo_clinico: this.form.motivo_clinico,
      resumen_hce: this.form.resumen_hce,
    }).subscribe({
      next: () => { this.saving.set(false); this.router.navigate(['/admin/derivaciones']); },
      error: (e) => { this.saving.set(false); this.error.set(e?.error?.detail || 'No se pudo crear la derivación.'); }
    });
  }
}
