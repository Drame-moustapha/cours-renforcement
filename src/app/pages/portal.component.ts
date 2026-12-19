import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../auth.service';
import { ChatComponent } from '../chat.component';
import { CourseCardComponent } from '../course-card.component';
import { JOURS, MOIS } from '../models';
import { Store } from '../store.service';
import { IconComponent } from '../icon.component';

@Component({
  selector: 'app-portal', standalone: true, imports: [IconComponent, ChatComponent, CourseCardComponent],
  template: `
  <div class="page" style="max-width:960px;margin:auto">
    @if (me(); as m) {
      <div class="banner"><div class="bar" style="margin:0"><div style="flex:1"><h2>{{ m.prenom }} {{ m.nom }}</h2>
        <span>{{ m.niveau }} {{ m.classe }} · identifiant {{ m.ident }} · {{ s.fmt(s.fee(m.niveau)) }} par mois</span></div>
        @if (s.cfg().waAdmin) { <a class="btn wa" [href]="s.waLink(s.cfg().waAdmin!, 'Bonjour, je suis ' + m.prenom + ' ' + m.nom + ' (' + m.niveau + ').')" target="_blank" rel="noopener"><app-icon name="message-circle" [size]="16" /> Écrire sur WhatsApp</a> }
        <button class="btn" (click)="logout()">Se déconnecter</button></div></div>
      <div class="tabs"><button [class.on]="tab === 'home'" (click)="tab = 'home'"><app-icon name="user" [size]="16" /> Mon espace</button><button [class.on]="tab === 'cours'" (click)="tab = 'cours'"><app-icon name="book-open" [size]="16" /> Mes cours</button><button [class.on]="tab === 'chat'" (click)="tab = 'chat'"><app-icon name="message" [size]="16" /> Messagerie</button></div>
      @switch (tab) {
        @case ('home') {
          <div class="grid"><div class="card kpi" style="--c:var(--g)"><span class="ico"><app-icon name="dollar" [size]="20" /></span><small>Total payé</small><b style="color:var(--g)">{{ s.fmt(s.paid(m)) }}</b></div>
            <div class="card kpi" style="--c:var(--r)"><span class="ico"><app-icon name="clock" [size]="20" /></span><small>Reste à payer</small><b style="color:var(--r)">{{ s.fmt(s.rest(m)) }}</b></div>
            <div class="card kpi"><span class="ico"><app-icon name="check-circle" [size]="20" /></span><small>Mois soldés</small><b>{{ soldes() }} / 8</b></div></div>
          <div class="card" style="margin-bottom:14px"><h3>Mes mensualités</h3><div class="mg">@for (mo of MOIS; track $index) { <div class="s{{ s.status(m, $index) }}"><b>{{ mo }}</b>{{ label($index) }}</div> }</div></div>
          @if (s.cfg().info) { <div class="card" style="margin-bottom:14px"><h3 class="mi"><app-icon name="megaphone" [size]="18" /> Annonce</h3><div style="white-space:pre-wrap">{{ s.cfg().info }}</div></div> }
          @if (group(); as g) { <a class="btn wa" style="margin-bottom:14px" [href]="g" target="_blank" rel="noopener"><app-icon name="message-circle" [size]="16" /> Rejoindre le groupe WhatsApp de ma classe</a> }
          <h3 style="margin-bottom:8px">Mon emploi du temps</h3>
          <div class="grid2">@for (j of days(); track j.jour) { <div class="card"><h3>{{ j.jour }}</h3>@for (x of j.items; track x.id) { <div class="sl"><span><b>{{ x.deb }}–{{ x.fin }}</b> · {{ x.matiere }}</span><span class="mut">{{ x.salle }}</span></div> }</div>
          } @empty { <div class="card emp">Aucun cours programmé pour le moment.</div> }</div>
        }
        @case ('cours') { <div class="grid2">@for (c of courses(); track c.id) { <app-course [c]="c" /> } @empty { <div class="card emp">Aucun cours publié pour votre niveau.</div> }</div> }
        @case ('chat') { <app-chat /> }
      }
    } @else { <div class="card emp">Chargement de votre espace…</div> }
  </div>`,
})
export class PortalComponent {
  s = inject(Store); private a = inject(Auth); private r = inject(Router); MOIS = MOIS; tab: 'home' | 'cours' | 'chat' = 'home';
  me = computed(() => this.s.students().find(x => x.id === this.a.session()?.refId));
  courses = computed(() => this.s.courses().filter(c => c.niveau === this.me()?.niveau));
  group = computed(() => { const g = this.s.cfg().groups?.[this.me()?.niveau ?? '']; return g && /^https:\/\/chat\.whatsapp\.com\//.test(g) ? g : null; });
  soldes = computed(() => { const m = this.me(); return m ? MOIS.filter((_, i) => this.s.status(m, i) === 0).length : 0; });
  days = computed(() => JOURS.map(jour => ({ jour, items: this.s.slots().filter(x => x.niveau === this.me()?.niveau && x.jour === jour).sort((x, y) => x.deb.localeCompare(y.deb)) })).filter(d => d.items.length));
  label(i: number) {
    const m = this.me()!, st = this.s.status(m, i);
    return st === 0 ? 'Payé' : st === 1 ? 'Partiel · reste ' + this.s.fmt(this.s.fee(m.niveau) - this.s.amt(m, i)) : 'Impayé';
  }
  async logout() { await this.a.logout(); this.r.navigateByUrl('/connexion'); }
}
