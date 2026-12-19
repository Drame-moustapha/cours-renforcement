import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../auth.service';
import { ChatComponent } from '../chat.component';
import { CourseCardComponent } from '../course-card.component';
import { JOURS, NIVEAUX } from '../models';
import { Store } from '../store.service';
import { IconComponent } from '../icon.component';
import { PagerComponent, pageOf } from '../pager.component';

@Component({
  selector: 'app-prof', standalone: true, imports: [PagerComponent, IconComponent, FormsModule, ChatComponent, CourseCardComponent],
  template: `
  <div class="page" style="max-width:1020px;margin:auto">
    <div class="banner"><div class="bar" style="margin:0"><div style="flex:1"><h1>Bonjour {{ a.session()?.name }}</h1><span>Identifiant : {{ me()?.ident }}</span></div>
      <button class="btn" (click)="logout()">Se déconnecter</button></div></div>
    @if (me(); as m) {
      <div class="tabs"><button [class.on]="tab === 'home'" (click)="tab = 'home'"><app-icon name="graduation" [size]="16" /> Élèves &amp; planning</button><button [class.on]="tab === 'cours'" (click)="tab = 'cours'"><app-icon name="book-open" [size]="16" /> Mes cours</button><button [class.on]="tab === 'chat'" (click)="tab = 'chat'"><app-icon name="message" [size]="16" /> Messagerie</button></div>
      @switch (tab) {
        @case ('home') {
          <div class="card" style="margin-bottom:14px"><h3>Mes matières</h3>
            @for (x of m.matieres; track x) { <span class="m s0" style="margin:2px;display:inline-block;cursor:default">{{ x }}</span> } @empty { <span class="mut">Aucune matière renseignée.</span> }</div>
          <div class="card" style="margin-bottom:14px"><h3>Mes élèves</h3>
            @if (niveaux().length) {
              <div class="bar"><select [ngModel]="cur()" (ngModelChange)="niv.set($event)">@for (n of niveaux(); track n) { <option [value]="n">{{ n }}</option> }</select>
                <input type="search" placeholder="Rechercher…" [ngModel]="q()" (ngModelChange)="q.set($event)"><span class="mut">{{ list().length }} élève(s)</span></div>
              <div class="tw" style="box-shadow:none"><table style="min-width:420px"><thead><tr><th class="l">Élève</th><th>Classe</th></tr></thead>
                <tbody>@for (x of paged(); track x.id) { <tr><td class="l"><b>{{ x.prenom }}</b> {{ x.nom }}</td><td>{{ x.classe }}</td></tr> }</tbody></table>
                @if (!list().length) { <div class="emp">Aucun élève dans ce niveau.</div> }</div>
              <app-pager [total]="list().length" [(page)]="page" [(size)]="size" />
            } @else { <div class="emp">Aucun niveau ne vous est encore attribué. Contactez l’administrateur.</div> }</div>
          <h3 style="margin-bottom:8px">Mon emploi du temps</h3>
          <div class="grid2">@for (j of days(); track j.jour) { <div class="card"><h3>{{ j.jour }}</h3>@for (x of j.items; track x.id) {
            <div class="sl"><span><b>{{ x.deb }}–{{ x.fin }}</b> · {{ x.matiere }}</span><span class="mut">{{ x.niveau }} {{ x.salle }}</span></div> }</div>
          } @empty { <div class="card emp">Aucun cours ne vous est encore attribué.</div> }</div>
        }
        @case ('cours') { <div class="grid2">@for (c of mesCours(); track c.id) { <app-course [c]="c" [stats]="true" /> } @empty { <div class="card emp">Aucun cours ne vous est rattaché. L’administrateur peut vous en attribuer dans « Cours ».</div> }</div> }
        @case ('chat') { <app-chat /> }
      }
    } @else { <div class="card emp">Chargement de votre profil…</div> }
  </div>`,
})
export class ProfComponent {
  s = inject(Store); a = inject(Auth); private r = inject(Router); niv = signal(''); q = signal(''); tab: 'home' | 'cours' | 'chat' = 'home';
  me = computed(() => this.s.teachers().find(t => t.id === this.a.session()?.refId));
  mine = computed(() => this.s.slots().filter(x => x.profId === this.me()?.id));
  mesCours = computed(() => this.s.courses().filter(c => c.profId === this.me()?.id));
  niveaux = computed(() => { const m = this.me(); return m ? NIVEAUX.filter(n => m.niveaux.includes(n) || this.mine().some(x => x.niveau === n)) : []; });
  cur = computed(() => this.niv() && this.niveaux().includes(this.niv()) ? this.niv() : this.niveaux()[0] ?? '');
  list = computed(() => this.s.students().filter(x => x.niveau === this.cur() && `${x.prenom} ${x.nom} ${x.classe}`.toLowerCase().includes(this.q().toLowerCase()))
    .sort((x, y) => (x.prenom + x.nom).localeCompare(y.prenom + y.nom)));
  page = signal(1); size = signal(10); paged = computed(() => pageOf(this.list(), this.page(), this.size()));
  constructor() { effect(() => { this.cur(); this.q(); untracked(() => this.page.set(1)); }); }
  days = computed(() => JOURS.map(jour => ({ jour, items: this.mine().filter(x => x.jour === jour).sort((x, y) => x.deb.localeCompare(y.deb)) })).filter(d => d.items.length));
  async logout() { await this.a.logout(); this.r.navigateByUrl('/connexion'); }
}
