import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChartConfiguration } from 'chart.js';
import { ChartComponent } from '../chart.component';
import { C, PAL, center, grad, kf } from '../chart-utils';
import { MOIS, MS, NIVEAUX } from '../models';
import { Store } from '../store.service';
import { IconComponent } from '../icon.component';

@Component({
  selector: 'app-dashboard', standalone: true, imports: [IconComponent, FormsModule, ChartComponent],
  template: `
  <div class="page">
    <div class="bar"><div style="flex:1"><h1>Tableau de bord</h1><p class="sub">Vue d’ensemble des élèves et des paiements</p></div>
      <select [ngModel]="niv()" (ngModelChange)="niv.set($event)"><option value="all">Tous les niveaux</option>@for (n of N; track n) { <option [value]="n">{{ n }}</option> }</select></div>
    <div class="grid">
      <div class="card kpi" style="--c:var(--pri)"><span class="ico"><app-icon name="users" [size]="20" /></span><small>Élèves</small><b>{{ k().n }}</b></div>
      <div class="card kpi" style="--c:var(--g)"><span class="ico"><app-icon name="dollar" [size]="20" /></span><small>Encaissé</small><b style="color:var(--g)">{{ s.fmt(k().en) }}</b></div>
      <div class="card kpi" style="--c:#3b82c4"><span class="ico"><app-icon name="target" [size]="20" /></span><small>Attendu (8 mois)</small><b>{{ s.fmt(k().ex) }}</b></div>
      <div class="card kpi" style="--c:var(--r)"><span class="ico"><app-icon name="clock" [size]="20" /></span><small>Reste à encaisser</small><b style="color:var(--r)">{{ s.fmt(k().ex - k().en) }}</b></div>
      <div class="card kpi" style="--c:var(--gold)"><span class="ico"><app-icon name="calendar" [size]="20" /></span><small>Mois courant ({{ cur().m }})</small><b>{{ cur().p }}%</b></div>
      <div class="card kpi" style="--c:var(--g)"><span class="ico"><app-icon name="check-circle" [size]="20" /></span><small>Élèves à jour</small><b>{{ k().ok }} / {{ k().n }}</b></div>
    </div>
    <div class="grid2">
      <div class="card" style="grid-column:span 2;min-width:0"><h3>Encaissé par mois vs attendu</h3><div class="ch"><app-chart [cfg]="bar()" /></div></div>
    </div>
    <div class="grid2">
      <div class="card"><h3>Taux de recouvrement global</h3><div class="ch" style="height:200px"><app-chart [cfg]="gauge()" /></div>
        <p class="mut" style="text-align:center;margin:0">{{ s.fmt(k().en) }} encaissés sur {{ s.fmt(k().ex) }}</p></div>
      <div class="card"><h3>Statut des mensualités par mois</h3><div class="ch"><app-chart [cfg]="status()" /></div></div>
      <div class="card"><h3>Cumul des encaissements</h3><div class="ch"><app-chart [cfg]="cum()" /></div></div>
    </div>
    <div class="grid2">
      <div class="card"><h3>Recouvrement par niveau</h3><div class="ch"><app-chart [cfg]="byNiv()" /></div></div>
      <div class="card"><h3>Répartition des élèves</h3><div class="ch"><app-chart [cfg]="eff()" /></div></div>
    </div>
    <div class="grid2">
      <div class="card" style="overflow-x:auto"><h3>Carte de chaleur : % encaissé par niveau et par mois</h3>
        <div class="heat"><span></span>@for (m of MS; track m) { <b>{{ m }}</b> }
          @for (r of heat(); track r.n) { <span><b style="text-align:left;color:var(--tx)">{{ r.n }}</b></span>@for (p of r.cells; track $index) { <span class="hc" [style.background]="bg(p)">{{ p }}%</span> } }</div></div>
      <div class="card"><h3>Plus gros restes à payer</h3>
        @for (x of top(); track x.id) { <div class="sl"><span><span class="avt" [style.background]="'hsl(' + hue(x.nom) + ' 45% 40%)'">{{ x.prenom[0] }}{{ x.nom[0] }}</span>{{ x.prenom }} {{ x.nom }} <span class="mut">· {{ x.niveau }}</span></span><b style="color:var(--not)">{{ s.fmt(s.rest(x)) }}</b></div> }
        @empty { <div class="emp">Tout est à jour</div> }</div>
    </div>
  </div>`,
})
export class DashboardComponent {
  s = inject(Store); N = NIVEAUX; MS = MS; niv = signal('all');
  list = computed(() => this.s.students().filter(x => this.niv() === 'all' || x.niveau === this.niv()));
  k = computed(() => {
    const L = this.list(), en = L.reduce((t, x) => t + this.s.paid(x), 0), ex = L.reduce((t, x) => t + this.s.due(x), 0);
    return { n: L.length, en, ex, tx: ex ? Math.round(100 * en / ex) : 0, ok: L.filter(x => this.s.rest(x) === 0).length };
  });
  perMonth = computed(() => MOIS.map((_, i) => ({
    p: this.list().reduce((t, x) => t + this.s.amt(x, i), 0), e: this.list().reduce((t, x) => t + this.s.fee(x.niveau), 0),
  })));
  /** Dernier mois ayant au moins un paiement. */
  cur = computed(() => { const pm = this.perMonth(); let i = 0; pm.forEach((x, j) => { if (x.p > 0) i = j; }); return { m: MS[i], p: pm[i].e ? Math.round(100 * pm[i].p / pm[i].e) : 0 }; });
  top = computed(() => this.list().filter(x => this.s.rest(x) > 0).sort((a, b) => this.s.rest(b) - this.s.rest(a)).slice(0, 6));
  hue = (t: string) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  bg = (p: number) => `color-mix(in srgb, #2e9e6b ${Math.min(p, 100)}%, var(--card))`;

  private money = { callbacks: { label: (c: { dataset: { label?: string }; parsed: { y: number | null } }) => ` ${c.dataset.label}: ${this.s.fmt(c.parsed.y ?? 0)}` } };

  bar = computed(() => ({ type: 'bar', data: { labels: MS, datasets: [
    { label: 'Attendu', data: this.perMonth().map(x => x.e), backgroundColor: C.m, borderRadius: 8, borderSkipped: false },
    { label: 'Encaissé', data: this.perMonth().map(x => x.p), backgroundColor: grad(C.p), borderRadius: 8, borderSkipped: false }] },
    options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { tooltip: this.money },
      scales: { y: { ticks: { callback: (v: string | number) => kf(Number(v)) }, grid: { color: '#8aa39a22' }, border: { display: false } }, x: { grid: { display: false } } } } } as unknown as ChartConfiguration));

  cum = computed(() => {
    const acc = (a: number[]) => { let t = 0; return a.map(v => t += v); };
    return { type: 'line', data: { labels: MS, datasets: [
      { label: 'Cumul encaissé', data: acc(this.perMonth().map(x => x.p)), borderColor: C.g, backgroundColor: C.g + '2e', fill: true, tension: .35, pointRadius: 4, pointBackgroundColor: C.g, borderWidth: 3 },
      { label: 'Cumul attendu', data: acc(this.perMonth().map(x => x.e)), borderColor: '#9db2a7', borderDash: [6, 5], pointRadius: 0, borderWidth: 2 }] },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { tooltip: this.money },
        scales: { y: { ticks: { callback: (v: string | number) => kf(Number(v)) }, grid: { color: '#8aa39a22' }, border: { display: false } }, x: { grid: { display: false } } } } } as unknown as ChartConfiguration;
  });

  gauge = computed(() => ({ type: 'doughnut', data: { labels: ['Encaissé', 'Reste'], datasets: [{ data: [this.k().tx, Math.max(100 - this.k().tx, 0)], backgroundColor: [C.g, '#dbe5df'], borderWidth: 0, borderRadius: 8 }] },
    options: { responsive: true, maintainAspectRatio: false, rotation: -90, circumference: 180, cutout: '72%', plugins: { legend: { display: false }, tooltip: { enabled: false } } },
    plugins: [center(() => this.k().tx + '%', 30)] } as unknown as ChartConfiguration));

  status = computed(() => {
    const c = MOIS.map((_, i) => { const a = [0, 0, 0]; this.list().forEach(x => a[this.s.status(x, i)]++); return a; });
    const ds = (l: string, j: number, col: string) => ({ label: l, data: c.map(a => a[j]), backgroundColor: col, borderRadius: 4 });
    return { type: 'bar', data: { labels: MS, datasets: [ds('Payés', 0, C.g), ds('Partiels', 1, C.o), ds('Impayés', 2, C.r)] },
      options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, grid: { color: '#8aa39a22' }, border: { display: false } } } } } as unknown as ChartConfiguration;
  });

  private perNiv = computed(() => NIVEAUX.map(n => {
    const a = this.s.students().filter(x => x.niveau === n);
    return { n, c: a.length, en: a.reduce((t, x) => t + this.s.paid(x), 0), re: a.reduce((t, x) => t + this.s.rest(x), 0) };
  }).filter(x => x.c));

  byNiv = computed(() => ({ type: 'bar', data: { labels: this.perNiv().map(x => x.n), datasets: [
    { label: 'Encaissé', data: this.perNiv().map(x => x.en), backgroundColor: C.g, borderRadius: 6 },
    { label: 'Reste', data: this.perNiv().map(x => x.re), backgroundColor: '#e9b3b3', borderRadius: 6 }] },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { tooltip: { callbacks: { label: (c: { dataset: { label?: string }; parsed: { x: number | null } }) => ` ${c.dataset.label}: ${this.s.fmt(c.parsed.x ?? 0)}` } } },
      scales: { x: { stacked: true, ticks: { callback: (v: string | number) => kf(Number(v)) }, grid: { color: '#8aa39a22' } }, y: { stacked: true, grid: { display: false } } } } } as unknown as ChartConfiguration));

  eff = computed(() => ({ type: 'doughnut', data: { labels: this.perNiv().map(x => x.n), datasets: [{ data: this.perNiv().map(x => x.c), backgroundColor: PAL, borderWidth: 2, borderColor: '#ffffff', hoverOffset: 8 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '64%', plugins: { legend: { position: 'right' } } },
    plugins: [center(() => String(this.perNiv().reduce((t, x) => t + x.c, 0)))] } as unknown as ChartConfiguration));

  heat = computed(() => {
    const out: { n: string; cells: number[] }[] = [];
    NIVEAUX.forEach(n => {
      const a = this.s.students().filter(x => x.niveau === n); if (!a.length) return;
      out.push({ n, cells: MOIS.map((_, i) => { const e = a.length * this.s.fee(n); return e ? Math.round(100 * a.reduce((t, x) => t + this.s.amt(x, i), 0) / e) : 0; }) });
    });
    return out;
  });
}
