import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChartConfiguration } from 'chart.js';
import { C, GRID, kf, monthlyBar, statusStack } from '../chart-utils';
import { ChartComponent } from '../chart.component';
import { IconComponent } from '../icon.component';
import { MOIS, MS, NIVEAUX } from '../models';
import { PagerComponent, pageOf } from '../pager.component';
import { Store } from '../store.service';

@Component({
  selector: 'app-stats', standalone: true, imports: [FormsModule, ChartComponent, PagerComponent, IconComponent],
  template: `
  <div class="page">
    <div class="bar"><div style="flex:1"><h1>Statistiques</h1><p class="sub">Analyse détaillée par niveau et par classe</p></div>
      <select [ngModel]="niv()" (ngModelChange)="niv.set($event)"><option value="all">Tous les niveaux</option>@for (n of N; track n) { <option [value]="n">{{ n }}</option> }</select></div>
    <div class="grid">
      <div class="card kpi" style="--c:var(--pri)"><span class="ico"><app-icon name="users" [size]="20" /></span><small>Élèves</small><b>{{ k().n }}</b></div>
      <div class="card kpi" style="--c:var(--g)"><span class="ico"><app-icon name="dollar" [size]="20" /></span><small>Encaissé</small><b>{{ s.fmt(k().en) }}</b></div>
      <div class="card kpi" style="--c:var(--r)"><span class="ico"><app-icon name="clock" [size]="20" /></span><small>Reste</small><b>{{ s.fmt(k().ex - k().en) }}</b></div>
      <div class="card kpi" style="--c:var(--gold)"><span class="ico"><app-icon name="pie" [size]="20" /></span><small>Taux de recouvrement</small><b>{{ k().tx }}%</b></div>
    </div>
    <div class="grid2">
      <div class="card"><h3>Évolution mensuelle</h3><div class="ch"><app-chart [cfg]="bars()" /></div></div>
      <div class="card"><h3>Statut des mensualités par mois</h3><div class="ch"><app-chart [cfg]="status()" /></div></div>
      <div class="card"><h3>Avancement des paiements par élève</h3><div class="ch"><app-chart [cfg]="progress()" /></div></div>
      <div class="card"><h3>Encaissé par classe</h3><div class="ch"><app-chart [cfg]="byClass()" /></div></div>
    </div>
    <h3 style="margin:18px 0 10px">Détail par classe</h3>
    <div class="tw"><table><thead><tr><th class="l">Classe</th><th>Élèves</th><th>Encaissé</th><th>Attendu</th><th>Reste</th><th>Taux</th></tr></thead>
      <tbody>@for (r of paged(); track r.classe) { <tr><td class="l"><b>{{ r.classe }}</b></td><td>{{ r.n }}</td><td>{{ s.fmt(r.en) }}</td><td>{{ s.fmt(r.ex) }}</td><td>{{ s.fmt(r.ex - r.en) }}</td>
        <td><span class="m s{{ r.tx >= 100 ? 0 : r.tx >= 50 ? 1 : 2 }}">{{ r.tx }}%</span></td></tr> }</tbody></table>
      @if (!rows().length) { <div class="emp">Aucune donnée.</div> }</div>
    <app-pager [total]="rows().length" [(page)]="page" [(size)]="size" />
  </div>`,
})
export class StatistiquesComponent {
  s = inject(Store); N = NIVEAUX; niv = signal('all'); page = signal(1); size = signal(10);
  list = computed(() => this.s.students().filter(x => this.niv() === 'all' || x.niveau === this.niv()));
  k = computed(() => {
    const L = this.list(), en = L.reduce((t, x) => t + this.s.paid(x), 0), ex = L.reduce((t, x) => t + this.s.due(x), 0);
    return { n: L.length, en, ex, tx: ex ? Math.round(100 * en / ex) : 0 };
  });
  rows = computed(() => {
    const m = new Map<string, { classe: string; n: number; en: number; ex: number }>();
    this.list().forEach(x => {
      const key = x.classe || x.niveau, r = m.get(key) ?? { classe: key, n: 0, en: 0, ex: 0 };
      r.n++; r.en += this.s.paid(x); r.ex += this.s.due(x); m.set(key, r);
    });
    return [...m.values()].map(r => ({ ...r, tx: r.ex ? Math.round(100 * r.en / r.ex) : 0 })).sort((a, b) => a.classe.localeCompare(b.classe));
  });
  paged = computed(() => pageOf(this.rows(), this.page(), this.size()));
  constructor() { effect(() => { this.niv(); untracked(() => this.page.set(1)); }); }

  bars = computed(() => monthlyBar(MS, MOIS.map((_, i) => this.list().reduce((t, x) => t + this.s.amt(x, i), 0)),
    MOIS.map(() => this.list().reduce((t, x) => t + this.s.fee(x.niveau), 0)), this.s.fmt));
  status = computed(() => statusStack(MS, MOIS.map((_, i) => { const a = [0, 0, 0]; this.list().forEach(x => a[this.s.status(x, i)]++); return a; })));
  progress = computed(() => {
    const b = [0, 0, 0, 0, 0];
    this.list().forEach(x => { const r = this.s.due(x) ? this.s.paid(x) / this.s.due(x) : 0; b[r >= 1 ? 4 : r >= .75 ? 3 : r >= .5 ? 2 : r >= .25 ? 1 : 0]++; });
    return { type: 'bar', data: { labels: ['0–25 %', '25–50 %', '50–75 %', '75–100 %', 'Soldé'], datasets: [{ label: 'Élèves', data: b, backgroundColor: [C.r, C.o, C.y, '#7fc79e', C.g], borderRadius: 8 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { ticks: { precision: 0 }, grid: GRID, border: { display: false } }, x: { grid: { display: false } } } } } as unknown as ChartConfiguration;
  });
  byClass = computed(() => {
    const r = [...this.rows()].sort((a, b) => b.en - a.en).slice(0, 12);
    return { type: 'bar', data: { labels: r.map(x => x.classe), datasets: [
      { label: 'Encaissé', data: r.map(x => x.en), backgroundColor: C.g, borderRadius: 6 }, { label: 'Reste', data: r.map(x => x.ex - x.en), backgroundColor: '#e9b3b3', borderRadius: 6 }] },
      options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, ticks: { callback: (v: string | number) => kf(Number(v)) }, grid: GRID }, y: { stacked: true, grid: { display: false } } } } } as unknown as ChartConfiguration;
  });
}
