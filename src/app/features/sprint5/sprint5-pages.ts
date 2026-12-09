import { Component, ElementRef, Input, OnChanges, OnInit, ViewChild, inject, signal } from '@angular/core';
import { WebrtcTeleconsultaService } from '../../core/services/webrtc-teleconsulta.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Alerta, ConsultaAsincrona, EntradaSala, ResultadoRppg, Riesgo, Sprint5Service, Verificacion, mensajeError } from './sprint5.service';

const ESTILO = `.s5{max-width:1100px;margin:24px auto;padding:24px;font-family:inherit;background:#fff;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.08)}
.s5 h2{font-size:22px;font-weight:700;color:#0f2b5b;margin:0 0 16px}.s5 h3{font-size:16px;font-weight:600;margin:18px 0 8px;color:#0f2b5b}
.s5 input,.s5 select,.s5 textarea{border:1px solid #cbd5e1;border-radius:6px;padding:6px 8px;margin:4px 8px 8px 0}.s5 label{margin-right:8px}
.s5 th{background:#f1f5f9;font-weight:600}
.s5 table{width:100%;border-collapse:collapse}.s5 th,.s5 td{padding:8px;border-bottom:1px solid #e5e7eb;text-align:left}
.s5 button{padding:6px 12px;border-radius:6px;border:1px solid #2563eb;background:#2563eb;color:#fff;cursor:pointer;margin-right:4px}
.s5 button.sec{background:#fff;color:#2563eb}.s5 .err{color:#b91c1c}.s5 .ok{color:#15803d}
.ALTA,.ALTO{color:#b91c1c;font-weight:600}.MEDIA,.MEDIO{color:#b45309}.BAJA,.BAJO{color:#15803d}`;

/** CU37 – Administración: publicar nueva versión de la plantilla de consentimiento. */
@Component({ selector: 'app-cu37-plantillas', standalone: true, imports: [CommonModule, FormsModule], styles: [ESTILO], template: `
<div class="s5"><h2>Consentimientos informados</h2>
<label>Tipo <select [(ngModel)]="tipo" (change)="cargar()"><option>TELECONSULTA</option><option>DATOS</option></select></label>
<p *ngIf="vigente() as v">Versión vigente: <b>{{v.version}}</b></p>
<textarea rows="10" style="width:100%" [(ngModel)]="texto"></textarea>
<button (click)="publicar()" [disabled]="texto.length < 20">Publicar nueva versión</button>
<p class="err">{{error()}}</p><p class="ok">{{info()}}</p></div>` })
export class PlantillasConsentimiento implements OnInit {
  private api = inject(Sprint5Service);
  tipo = 'TELECONSULTA'; texto = '';
  vigente = signal<{ version: number } | null>(null); error = signal(''); info = signal('');
  ngOnInit() { this.cargar(); }
  cargar() { this.api.plantillaVigente(this.tipo).subscribe({ next: (v) => { this.vigente.set(v); this.texto = v.texto; }, error: () => this.vigente.set(null) }); }
  publicar() { this.error.set(''); this.api.publicarPlantilla(this.tipo, this.texto).subscribe({
    next: () => { this.info.set('Versión publicada: los pacientes deberán volver a firmar'); this.cargar(); },
    error: (e) => this.error.set(mensajeError(e)) }); }
}

/** CU38 – Panel de sala de espera virtual del médico. */
@Component({ selector: 'app-cu38-sala', standalone: true, imports: [CommonModule], styles: [ESTILO], template: `
<div class="s5"><h2>Sala de espera virtual</h2>
<table><tr><th>Paciente</th><th>Hora</th><th>Cámara</th><th>Micrófono</th><th>Red</th><th></th></tr>
<tr *ngFor="let e of entradas()"><td>{{e.paciente}}</td><td>{{e.hora}}</td><td>{{e.resultado['camara']}}</td>
<td>{{e.resultado['microfono']}}</td><td>{{e.resultado['red']}}</td><td><button (click)="admitir(e)">Admitir</button></td></tr></table>
<p *ngIf="!entradas().length">No hay pacientes esperando.</p><p class="err">{{error()}}</p></div>` })
export class SalaEsperaMedico implements OnInit {
  private api = inject(Sprint5Service); private router = inject(Router);
  entradas = signal<EntradaSala[]>([]); error = signal('');
  ngOnInit() { this.cargar(); setInterval(() => this.cargar(), 10000); }
  cargar() { this.api.salaEspera().subscribe({ next: (r) => this.entradas.set(r), error: (e) => this.error.set(mensajeError(e)) }); }
  admitir(e: EntradaSala) { this.api.admitir(e.id).subscribe({ next: () => this.router.navigate(['/admin/consulta-virtual'], { queryParams: { cita: e.id_cita } }), error: (x) => this.error.set(mensajeError(x)) }); }
}

/** CU39 – Revisión manual de identidad (recepción). */
@Component({ selector: 'app-cu39-revision', standalone: true, imports: [CommonModule], styles: [ESTILO], template: `
<div class="s5"><h2>Verificaciones de identidad en revisión</h2>
<table><tr><th>Paciente</th><th>Similitud</th><th>Intentos</th><th></th></tr>
<tr *ngFor="let v of pendientes()"><td>#{{v.id_paciente}}</td><td>{{v.similitud | number:'1.2-2'}}</td><td>{{v.intentos}}</td>
<td><button (click)="decidir(v,'aprobar')">Aprobar</button><button class="sec" (click)="decidir(v,'rechazar')">Rechazar</button></td></tr></table>
<p *ngIf="!pendientes().length">Sin casos pendientes.</p></div>` })
export class RevisionIdentidad implements OnInit {
  private api = inject(Sprint5Service); pendientes = signal<Verificacion[]>([]);
  ngOnInit() { this.cargar(); }
  cargar() { this.api.pendientesIdentidad().subscribe((r) => this.pendientes.set(r)); }
  decidir(v: Verificacion, d: 'aprobar' | 'rechazar') { this.api.revisarIdentidad(v.id, d).subscribe(() => this.cargar()); }
}

/** CU40 + CU41 – Exploración en teleconsulta: signos por cámara (rPPG) y anotación de capturas. */
@Component({ selector: 'app-cu40-41-exploracion', standalone: true, imports: [CommonModule, FormsModule], styles: [ESTILO + `.lienzo{position:relative;display:inline-block}.lienzo canvas{position:absolute;left:0;top:0}`], template: `
<div class="s5"><h2>Exploración remota – cita #{{idCita}}</h2>
<p *ngIf="!stream" class="err">Abra esta herramienta desde la teleconsulta activa: mide y anota sobre el video del paciente.</p>
<p *ngIf="stream" class="ok">Video del paciente en vivo · {{enviando() ? 'los trazos se envían al paciente' : 'canal de anotaciones aún no conectado'}}</p>
<div class="lienzo"><video #video autoplay muted playsinline width="640" height="480"></video>
<canvas #dibujo width="640" height="480" (mousedown)="trazando=true;iniciar($event)" (mousemove)="trazar($event)" (mouseup)="trazando=false"></canvas></div>
<div><button (click)="medir()" [disabled]="midiendo()">{{midiendo() ? 'Midiendo… ' + restante() + ' s' : 'Medir signos (20 s)'}}</button>
<button class="sec" (click)="guardarCaptura()">Capturar y guardar anotación</button>
<button class="sec" (click)="limpiar()">Borrar trazos</button>
<input placeholder="Nota" [(ngModel)]="nota"></div>
<p *ngIf="resultado() as r">FC: <b>{{r.lpm ?? '–'}} lpm</b> · FR: <b>{{r.rpm ?? '–'}} rpm</b> · calidad {{r.calidad}}
<span class="err" *ngIf="r.mensaje"> – {{r.mensaje}}</span></p><p class="err">{{error()}}</p><p class="ok">{{info()}}</p></div>` })
export class ExploracionRemota implements OnInit, OnChanges {
  @ViewChild('video', { static: true }) video!: ElementRef<HTMLVideoElement>;
  @ViewChild('dibujo', { static: true }) dibujo!: ElementRef<HTMLCanvasElement>;
  /** Stream remoto del paciente (WebRTC) que entrega la teleconsulta. */
  @Input() stream: MediaStream | null = null;
  @Input() idCita = 0;
  private api = inject(Sprint5Service);
  private rtc = inject(WebrtcTeleconsultaService);
  nota = ''; trazando = false; enviando = signal(false);
  midiendo = signal(false); restante = signal(0); resultado = signal<ResultadoRppg | null>(null); error = signal(''); info = signal('');
  ngOnInit() {
    if (!this.idCita) this.idCita = Number(new URLSearchParams(location.search).get('cita') ?? 0);
    this.ngOnChanges();
  }
  ngOnChanges() { if (this.video) this.video.nativeElement.srcObject = this.stream; }
  /** Promedia el RGB de la región de la frente (tercio central superior) a 30 fps durante 20 s. */
  medir() {
    if (!this.stream) { this.error.set('No hay video del paciente'); return; }
    const fps = 30, total = fps * 20, rgb: number[][] = [];
    const c = document.createElement('canvas'); c.width = 64; c.height = 32; const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const v = this.video.nativeElement; this.midiendo.set(true);
    const t = setInterval(() => {
      ctx.drawImage(v, v.videoWidth * 0.35, v.videoHeight * 0.12, v.videoWidth * 0.3, v.videoHeight * 0.12, 0, 0, 64, 32);
      const d = ctx.getImageData(0, 0, 64, 32).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4; rgb.push([r / n, g / n, b / n]); this.restante.set(Math.ceil((total - rgb.length) / fps));
      if (rgb.length >= total) { clearInterval(t); this.midiendo.set(false);
        this.api.medirRppg(this.idCita, fps, rgb).subscribe({ next: (x) => this.resultado.set(x), error: (e) => this.error.set(mensajeError(e)) }); }
    }, 1000 / fps);
  }
  private pos(e: MouseEvent) { const r = this.dibujo.nativeElement.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  private enviar(tipo: 'inicio' | 'punto' | 'limpiar', x = 0, y = 0) {
    const c = this.dibujo.nativeElement;
    this.enviando.set(this.rtc.enviarAnotacion({ tipo, x: x / c.width, y: y / c.height }));
  }
  iniciar(e: MouseEvent) { const ctx = this.dibujo.nativeElement.getContext('2d')!; const [x, y] = this.pos(e); ctx.beginPath(); ctx.moveTo(x, y);
    this.enviar('inicio', x, y); }
  trazar(e: MouseEvent) { if (!this.trazando) return; const ctx = this.dibujo.nativeElement.getContext('2d')!; const [x, y] = this.pos(e);
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.lineTo(x, y); ctx.stroke(); this.enviar('punto', x, y); }
  limpiar() { const c = this.dibujo.nativeElement; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); this.enviar('limpiar'); }
  guardarCaptura() {
    const c = document.createElement('canvas'); c.width = 640; c.height = 480; const ctx = c.getContext('2d')!;
    ctx.drawImage(this.video.nativeElement, 0, 0, 640, 480); ctx.drawImage(this.dibujo.nativeElement, 0, 0);
    this.api.guardarCaptura(this.idCita, c.toDataURL('image/png'), this.nota).subscribe({
      next: () => this.info.set('Captura anotada guardada en la consulta'), error: (e) => this.error.set(mensajeError(e)) });
  }
}

/** CU42 + CU44 – Evolución de movilidad articular y análisis de tos del paciente. */
@Component({ selector: 'app-cu42-44-seguimiento', standalone: true, imports: [CommonModule, FormsModule], styles: [ESTILO], template: `
<div class="s5"><h2>Seguimiento del paciente</h2><label>Paciente <input type="number" [(ngModel)]="id"></label>
<button (click)="cargar()">Ver</button>
<h3>Movilidad articular</h3><table><tr><th>Fecha</th><th>Articulación</th><th>Ángulo máx.</th></tr>
<tr *ngFor="let m of movilidad()"><td>{{m.medido_en | date:'short'}}</td><td>{{m.articulacion}}</td><td>{{m.angulo_max}}°</td></tr></table>
<h3>Análisis de tos</h3><table><tr><th>Fecha</th><th>Clase</th><th>Confianza</th><th>Episodios</th></tr>
<tr *ngFor="let t of tos()"><td>{{t.creado_en | date:'short'}}</td><td>{{t.clase}}</td><td>{{t.confianza | percent}}</td><td>{{t.episodios}}</td></tr></table>
<p class="err">{{error()}}</p></div>` })
export class SeguimientoPaciente {
  private api = inject(Sprint5Service); id = 0; error = signal('');
  movilidad = signal<{ articulacion: string; angulo_max: number; medido_en: string }[]>([]);
  tos = signal<{ clase: string; confianza: number; episodios: number; creado_en: string }[]>([]);
  cargar() { this.error.set('');
    this.api.movilidad(this.id).subscribe({ next: (r) => this.movilidad.set(r), error: (e) => this.error.set(mensajeError(e)) });
    this.api.tos(this.id).subscribe({ next: (r) => this.tos.set(r), error: (e) => this.error.set(mensajeError(e)) }); }
}

/** CU43 – Bandeja priorizada de consultas asíncronas. */
@Component({ selector: 'app-cu43-bandeja', standalone: true, imports: [CommonModule, FormsModule], styles: [ESTILO], template: `
<div class="s5"><h2>Consultas asíncronas</h2>
<div *ngFor="let c of bandeja()" style="border:1px solid #e5e7eb;border-radius:8px;padding:12px;margin-bottom:8px">
<b [class]="c.prioridad">{{c.prioridad}}</b> ({{c.puntaje_ia | percent}}) · plazo {{c.plazo | date:'short'}}
<span class="err" *ngIf="c.vencida"> · VENCIDA</span><p>{{c.descripcion}}</p>
<textarea rows="2" style="width:100%" [(ngModel)]="respuestas[c.id]" placeholder="Respuesta al paciente"></textarea>
<button (click)="responder(c)">Responder</button></div>
<p *ngIf="!bandeja().length">Bandeja vacía.</p><p class="err">{{error()}}</p></div>` })
export class BandejaAsincrona implements OnInit {
  private api = inject(Sprint5Service); bandeja = signal<ConsultaAsincrona[]>([]); respuestas: Record<number, string> = {}; error = signal('');
  ngOnInit() { this.cargar(); }
  cargar() { this.api.bandejaAsincrona().subscribe((r) => this.bandeja.set(r)); }
  responder(c: ConsultaAsincrona) { this.api.responder(c.id, this.respuestas[c.id] ?? '').subscribe({ next: () => this.cargar(), error: (e) => this.error.set(mensajeError(e)) }); }
}

/** CU46 – Panel de riesgo de inasistencia. */
@Component({ selector: 'app-cu46-inasistencias', standalone: true, imports: [CommonModule, FormsModule], styles: [ESTILO], template: `
<div class="s5"><h2>Riesgo de inasistencia</h2><label>Fecha <input type="date" [(ngModel)]="fecha"></label>
<button (click)="calcular()">Calcular</button>
<table><tr><th>Cita</th><th>Probabilidad</th><th>Nivel</th><th>Acción</th><th></th></tr>
<tr *ngFor="let r of riesgos()"><td>#{{r.id_cita}}</td><td>{{r.probabilidad | percent}}</td><td [class]="r.nivel">{{r.nivel}}</td><td>{{r.accion ?? '–'}}</td>
<td><button (click)="actuar(r,'recordatorio')">Recordatorio</button><button class="sec" (click)="actuar(r,'reasignar')">Liberar cupo</button></td></tr></table>
<p class="err">{{error()}}</p></div>` })
export class PanelInasistencias implements OnInit {
  private api = inject(Sprint5Service); fecha = ''; riesgos = signal<Riesgo[]>([]); error = signal('');
  ngOnInit() { this.api.riesgos().subscribe((r) => this.riesgos.set(r)); }
  calcular() { this.api.calcularRiesgos(this.fecha || undefined).subscribe({ next: () => this.ngOnInit(), error: (e) => this.error.set(mensajeError(e)) }); }
  actuar(r: Riesgo, a: 'recordatorio' | 'reasignar') { this.error.set(''); this.api.actuarRiesgo(r.id_cita, a).subscribe({ next: () => this.ngOnInit(), error: (e) => this.error.set(mensajeError(e)) }); }
}

/** CU47 – Vigilancia epidemiológica. */
@Component({ selector: 'app-cu47-epidemiologia', standalone: true, imports: [CommonModule], styles: [ESTILO], template: `
<div class="s5"><h2>Vigilancia epidemiológica</h2><button (click)="detectar()">Analizar semana actual</button> <span class="ok">{{info()}}</span>
<table><tr><th>Semana</th><th>CIE-10</th><th>Casos</th><th>Umbral</th><th>Estado</th><th></th></tr>
<tr *ngFor="let a of alertas()"><td>{{a.semana}}</td><td>{{a.codigo_cie}}</td><td>{{a.casos}}</td><td>{{a.umbral}}</td><td>{{a.estado}}</td>
<td><button *ngIf="a.estado==='ACTIVA'" (click)="atender(a)">Marcar atendida</button></td></tr></table></div>` })
export class VigilanciaEpidemiologica implements OnInit {
  private api = inject(Sprint5Service); alertas = signal<Alerta[]>([]); info = signal('');
  ngOnInit() { this.api.alertas().subscribe((r) => this.alertas.set(r)); }
  detectar() { this.api.detectarBrotes().subscribe((r) => { this.info.set(`${r.alertas_nuevas.length} alerta(s) nueva(s)`); this.ngOnInit(); }); }
  atender(a: Alerta) { this.api.atenderAlerta(a.id).subscribe(() => this.ngOnInit()); }
}

/** CU48 – Intercambio HL7 FHIR R4. */
@Component({ selector: 'app-cu48-fhir', standalone: true, imports: [CommonModule, FormsModule], styles: [ESTILO], template: `
<div class="s5"><h2>Intercambio HL7 FHIR</h2>
<h3>Exportar</h3><label>Paciente <input type="number" [(ngModel)]="idPaciente"></label><button (click)="exportar()">Descargar Bundle</button>
<h3>Importar</h3><input placeholder="Institución de origen" [(ngModel)]="institucion"> <input type="file" accept=".json" (change)="archivo($event)">
<p class="err">{{error()}}</p><p class="ok">{{info()}}</p>
<pre *ngIf="bundle()" style="max-height:260px;overflow:auto;background:#0f172a;color:#e2e8f0;padding:12px;border-radius:8px;font-size:12px">{{bundle()}}</pre></div>` })
export class IntercambioFhir {
  private api = inject(Sprint5Service); idPaciente = 0; institucion = ''; bundle = signal(''); error = signal(''); info = signal('');
  exportar() { this.error.set(''); this.api.exportarFhir(this.idPaciente).subscribe({
    next: (b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(b, null, 2)], { type: 'application/fhir+json' }));
      a.download = `paciente-${this.idPaciente}-fhir.json`; a.click();
      this.bundle.set(JSON.stringify(b, null, 2)); this.info.set(`Bundle FHIR R4 validado: ${(b as { entry: unknown[] }).entry.length} recursos`); },
    error: (e) => this.error.set(mensajeError(e)) }); }
  async archivo(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0]; if (!f) return; this.error.set('');
    let bundle: object; try { bundle = JSON.parse(await f.text()); } catch { this.error.set('El archivo no es JSON válido'); return; }
    this.api.importarFhir(this.institucion || f.name, bundle).subscribe({
      next: (r) => this.info.set('Importado: ' + Object.entries(r.recursos).map(([k, v]) => `${v} ${k}`).join(', ')),
      error: (e) => this.error.set(mensajeError(e)) });
  }
}
