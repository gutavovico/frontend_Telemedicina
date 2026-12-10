import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ReferralsService } from '../../services/referrals.service';
import { DerivacionMedica } from '../../models/referral.models';
import { AuthService } from '../../../../../core/services/auth.service';
import { Header } from '../../../../../shared/components/header/header';
import { Footer } from '../../../../../shared/components/footer/footer';

@Component({
  selector: 'app-referral-list',
  standalone: true,
  imports: [CommonModule, Header, Footer, RouterModule, FormsModule],
  template: `
  <app-header *ngIf="!embedded()"></app-header>
  <main class="min-h-[calc(100vh-140px)] bg-[#F0F5FB] py-8 px-4">
    <div class="max-w-6xl mx-auto space-y-4">
      <div class="bg-white p-6 rounded-2xl border border-[#E8EDF4] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-[#293954]">{{ isPaciente() ? 'Mis Derivaciones' : 'Derivaciones Médicas' }}</h1>
          <p class="text-sm text-gray-500">Gestión de interconsultas y continuidad asistencial.</p>
        </div>
        <a *ngIf="canCreate()" routerLink="/admin/derivaciones/nueva" class="px-4 py-2 rounded-xl bg-[#049CAB] text-white text-sm font-semibold">Nueva derivación</a>
      </div>
      <div *ngIf="feedback()" class="p-3 rounded-xl text-sm" [class.bg-emerald-50]="ok()" [class.text-emerald-700]="ok()" [class.bg-rose-50]="!ok()" [class.text-rose-700]="!ok()">{{feedback()}}</div>
      <div class="bg-white rounded-2xl border border-[#E8EDF4] overflow-auto">
        <table class="min-w-full text-sm">
          <thead class="bg-[#F0F5FB] text-[#293954]"><tr>
            <th class="p-3 text-left">Paciente</th><th class="p-3 text-left">Especialidad destino</th><th class="p-3 text-left">Prioridad</th><th class="p-3 text-left">Estado</th><th class="p-3 text-left">Vence</th><th class="p-3 text-left">Acciones</th>
          </tr></thead>
          <tbody>
            <tr *ngFor="let d of items()" class="border-t border-[#E8EDF4]">
              <td class="p-3">{{d.paciente_nombre || ('#'+d.id_paciente)}}</td>
              <td class="p-3">{{d.especialidad_destino_nombre || ('#'+d.id_especialidad_destino)}}</td>
              <td class="p-3">{{d.prioridad}}</td>
              <td class="p-3"><span class="px-2 py-1 rounded-full text-xs font-bold"
                [class.bg-amber-50]="d.estado==='PENDIENTE'" [class.text-amber-700]="d.estado==='PENDIENTE'"
                [class.bg-blue-50]="d.estado==='AGENDADA'" [class.text-blue-700]="d.estado==='AGENDADA'"
                [class.bg-emerald-50]="d.estado==='ATENDIDA'" [class.text-emerald-700]="d.estado==='ATENDIDA'"
                [class.bg-rose-50]="d.estado==='VENCIDA'" [class.text-rose-700]="d.estado==='VENCIDA'">{{d.estado}}</span></td>
              <td class="p-3">{{d.fecha_vencimiento | date:'shortDate'}}</td>
              <td class="p-3 flex gap-2 flex-wrap">
                <button *ngIf="isPaciente() && d.estado==='PENDIENTE'" (click)="agendar(d)" class="px-3 py-1.5 rounded-lg bg-[#049CAB] text-white">Agendar cita</button>
                <button *ngIf="canAtender(d)" (click)="marcarAtendida(d)" class="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700">Marcar atendida</button>
              </td>
            </tr>
            <tr *ngIf="!loading() && items().length===0"><td colspan="6" class="p-6 text-center text-gray-500">No hay derivaciones.</td></tr>
          </tbody>
        </table>
        <div *ngIf="loading()" class="p-6 text-center text-gray-500">Cargando...</div>
      </div>
    </div>
  </main>
  <app-footer *ngIf="!embedded()"></app-footer>`
})
export class ReferralListPage implements OnInit {
  private readonly service = inject(ReferralsService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly items = signal<DerivacionMedica[]>([]);
  readonly loading = signal(false);
  readonly embedded = signal(false);
  readonly feedback = signal<string | null>(null);
  readonly ok = signal(true);

  ngOnInit(): void { this.embedded.set(this.router.url.startsWith('/admin')); this.cargar(); }
  isPaciente(): boolean { const r = (this.auth.currentUser() as any)?.role || (this.auth.currentUser() as any)?.rol; return r === 'PACIENTE'; }
  canCreate(): boolean { const r = (this.auth.currentUser() as any)?.role || (this.auth.currentUser() as any)?.rol; return r === 'MEDICO' || r === 'ADMIN'; }
  canAtender(d: DerivacionMedica): boolean {
    const r = (this.auth.currentUser() as any)?.role || (this.auth.currentUser() as any)?.rol;
    return (r === 'MEDICO' || r === 'ADMIN') && (d.estado === 'PENDIENTE' || d.estado === 'AGENDADA');
  }

  cargar(): void {
    this.loading.set(true);
    const req = this.isPaciente() ? this.service.mias() : this.service.listar();
    req.subscribe({
      next: (r) => { this.items.set(r.items || []); this.loading.set(false); },
      error: (e) => { this.loading.set(false); this.ok.set(false); this.feedback.set(e?.error?.detail || 'No se pudieron cargar derivaciones.'); }
    });
  }

  agendar(d: DerivacionMedica): void {
    this.router.navigate(['/especialistas'], { queryParams: { especialidad: d.id_especialidad_destino, derivacion: d.id_derivacion } });
  }

  marcarAtendida(d: DerivacionMedica): void {
    this.service.cambiarEstado(d.id_derivacion, 'ATENDIDA').subscribe({
      next: () => { this.ok.set(true); this.feedback.set('Derivación marcada como atendida.'); this.cargar(); },
      error: (e) => { this.ok.set(false); this.feedback.set(e?.error?.detail || 'No se pudo actualizar.'); }
    });
  }
}
