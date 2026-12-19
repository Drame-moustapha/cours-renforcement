import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PagerComponent, pageOf } from '../pager.component';
import { ChartComponent } from '../chart.component';
import { donut, monthlyBar } from '../chart-utils';
import { MOIS, MS, NIVEAUX, Student } from '../models';
import { Store } from '../store.service';

@Component({
  selector: 'app-payments', standalone: true, imports: [FormsModule, PagerComponent, ChartComponent],
  template: `
  <div class="page">
    <h1>Suivi des paiements</h1>
    <div class="bar" style="margin-top:10px">
      <select [ngModel]="niv()" (ngModelChange)="niv.set($event)">@for (n of N; track n) { <option [value]="n">{{ n }}</option> }</select>
      <input type="search" placeholder="Rechercher…" [ngModel]="q()" (ngModelChange)="q.set($event)">
      <span class="mut">Tarif : {{ s.fmt(s.fee(niv())) }} / mois · cliquez sur un mois pour saisir un paiement</span>
    </div>
    <div class="grid2">
      <div class="card"><h3>Évolution des paiements · {{ niv() }}</h3><div class="ch" style="height:220px"><app-chart [cfg]="bars()" /></div></div>
      <div class="card"><h3>Statut des mensualités · {{ niv() }}</h3><div class="ch" style="height:220px"><app-chart [cfg]="status()" /></div></div>
    </div>
    <div class="tw"><table style="min-width:900px">
      <thead><tr><th class="l">Élève</th>@for (m of MS; track m) { <th>{{ m }}</th> }<th>Reste</th></tr></thead>
      <tbody>@for (x of paged(); track x.id) {
        <tr><td class="l"><b>{{ x.prenom }}</b> {{ x.nom }}<div class="mut" style="font-size:.75rem">{{ x.classe }}</div></td>
          @for (m of MS; track $index) { <td><button class="m s{{ s.status(x, $index) }}" (click)="open(x, $index)">{{ s.amt(x, $index) ? s.fmt(s.amt(x, $index)) : '—' }}</button></td> }
          <td><b>{{ s.fmt(s.rest(x)) }}</b></td></tr>
      }</tbody></table>
      @if (!list().length) { <div class="emp">Aucun élève dans ce niveau.</div> }
    </div>
    <app-pager [total]="list().length" [(page)]="page" [(size)]="size" />
  </div>
  @if (sel) {
    <div class="ov" (click)="sel = null"><div class="md" (click)="$event.stopPropagation()">
      <h2>{{ sel.s.prenom }} {{ sel.s.nom }}</h2><div class="mut">{{ MOIS[sel.i] }} · tarif {{ s.fmt(s.fee(sel.s.niveau)) }}</div>
      <label>Montant payé (FCFA)</label><input type="number" min="0" [(ngModel)]="amount">
      <div class="row" style="justify-content:flex-start"><button class="btn" (click)="amount = s.fee(sel.s.niveau)">Payé en entier</button><button class="btn d" (click)="amount = 0">Aucun paiement</button></div>
      <div class="row"><button class="btn" (click)="sel = null">Annuler</button><button class="btn p" (click)="save()">Enregistrer</button></div>
    </div></div>
  }`,
})
export class PaymentsComponent {
  s = inject(Store); N = NIVEAUX; MS = MS; MOIS = MOIS; niv = signal('Seconde'); q = signal('');
  sel: { s: Student; i: number } | null = null; amount = 0;
  list = computed(() => this.s.students().filter(x => x.niveau === this.niv() && `${x.prenom} ${x.nom} ${x.classe}`.toLowerCase().includes(this.q().toLowerCase()))
    .sort((a, b) => (a.prenom + a.nom).localeCompare(b.prenom + b.nom)));
  page = signal(1); size = signal(10); paged = computed(() => pageOf(this.list(), this.page(), this.size()));
  constructor() { effect(() => { this.niv(); this.q(); untracked(() => this.page.set(1)); }); }
  private all = computed(() => this.s.students().filter(x => x.niveau === this.niv()));
  bars = computed(() => monthlyBar(MS, MOIS.map((_, i) => this.all().reduce((t, x) => t + this.s.amt(x, i), 0)), MOIS.map(() => this.all().length * this.s.fee(this.niv())), this.s.fmt));
  status = computed(() => {
    const c = [0, 0, 0]; this.all().forEach(x => MOIS.forEach((_, i) => c[this.s.status(x, i)]++));
    return donut(['Payées', 'Partielles', 'Impayées'], c, ['#2e9e6b', '#e8a317', '#d64545']);
  });
  open(x: Student, i: number) { this.sel = { s: x, i }; this.amount = this.s.amt(x, i); }
  save() { if (this.sel) { this.s.setPay(this.sel.s.id, this.sel.i, Math.max(Number(this.amount) || 0, 0)); this.sel = null; } }
}
