import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NIVEAUX, Student } from '../models';
import { Auth } from '../auth.service';
import { Store, uid } from '../store.service';
import { IconComponent } from '../icon.component';
import { PagerComponent, pageOf } from '../pager.component';

@Component({
  selector: 'app-students', standalone: true, imports: [PagerComponent, IconComponent, FormsModule],
  template: `
  <div class="page">
    <div class="bar"><h1 style="flex:1">Élèves</h1><button class="btn p" (click)="add()">+ Ajouter un élève</button></div>
    <div class="bar">
      <select [ngModel]="niv()" (ngModelChange)="niv.set($event)"><option value="all">Tous les niveaux</option>@for (n of N; track n) { <option [value]="n">{{ n }}</option> }</select>
      <input type="search" placeholder="Rechercher un nom, une classe…" [ngModel]="q()" (ngModelChange)="q.set($event)">
      <span class="mut">{{ list().length }} élève(s)</span>
    </div>
    <div class="tw"><table>
      <thead><tr><th class="l">Élève</th><th>Identifiant</th><th>Niveau</th><th>Classe</th><th>Téléphone</th><th>Payé</th><th>Reste</th><th></th></tr></thead>
      <tbody>@for (x of paged(); track x.id) {
        <tr><td class="l"><span class="avt" [style.background]="'hsl(' + hue(x.nom) + ' 45% 40%)'">{{ x.prenom[0] }}{{ x.nom[0] }}</span><b>{{ x.prenom }}</b> {{ x.nom }}</td><td><b>{{ x.ident }}</b></td><td>{{ x.niveau }}</td><td>{{ x.classe }}</td><td>{{ x.tel }}</td>
          <td>{{ s.fmt(s.paid(x)) }}</td><td><span class="m s{{ s.rest(x) ? 2 : 0 }}">{{ s.rest(x) ? s.fmt(s.rest(x)) : 'Soldé' }}</span></td>
          <td>@if (x.tel) { <a class="ic" [href]="s.waLink(x.tel, 'Bonjour,')" target="_blank" rel="noopener" title="WhatsApp"><app-icon name="message-circle" [size]="16" /></a> }<button class="ic" (click)="edit(x)" aria-label="Modifier"><app-icon name="edit" [size]="16" /></button><button class="ic" (click)="del=x" aria-label="Supprimer"><app-icon name="trash" [size]="16" /></button></td></tr>
      }</tbody></table>
      @if (!list().length) { <div class="emp">Aucun élève pour ce filtre. Ajoutez-en un avec le bouton en haut.</div> }
    </div>
    <app-pager [total]="list().length" [(page)]="page" [(size)]="size" />
  </div>
  @if (f) {
    <div class="ov" (click)="f = null"><div class="md" (click)="$event.stopPropagation()">
      <h2>{{ exists ? 'Modifier l’élève' : 'Nouvel élève' }}</h2>
      <label>Prénom</label><input [(ngModel)]="f.prenom"><label>Nom</label><input [(ngModel)]="f.nom">
      <label>Niveau</label><select [(ngModel)]="f.niveau">@for (n of N; track n) { <option [value]="n">{{ n }}</option> }</select>
      <label>Classe (ex : 2nde S1C)</label><input [(ngModel)]="f.classe">
      <label>Téléphone (les 4 derniers chiffres servent de code élève)</label><input [(ngModel)]="f.tel" inputmode="tel">
      <div class="row"><button class="btn" (click)="f = null">Annuler</button><button class="btn p" (click)="save()">Enregistrer</button></div>
    </div></div>
  }
  @if (del) {
    <div class="ov" (click)="del = null"><div class="md" (click)="$event.stopPropagation()">
      <h2>Supprimer {{ del.prenom }} {{ del.nom }} ?</h2><p class="mut">Ses paiements seront aussi supprimés.</p>
      <div class="row"><button class="btn" (click)="del = null">Annuler</button><button class="btn p" (click)="s.remove(del.id); del = null">Supprimer</button></div>
    </div></div>
  }`,
})
export class StudentsComponent {
  s = inject(Store); private a = inject(Auth); N = NIVEAUX; niv = signal('all'); q = signal('');
  f: Student | null = null; del: Student | null = null; exists = false;
  list = computed(() => {
    const q = this.q().toLowerCase();
    return this.s.students().filter(x => (this.niv() === 'all' || x.niveau === this.niv()) && `${x.prenom} ${x.nom} ${x.classe}`.toLowerCase().includes(q))
      .sort((a, b) => (a.prenom + a.nom).localeCompare(b.prenom + b.nom));
  });
  page = signal(1); size = signal(10); paged = computed(() => pageOf(this.list(), this.page(), this.size()));
  constructor() { effect(() => { this.niv(); this.q(); untracked(() => this.page.set(1)); }); }
  hue = (v: string) => [...v].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  add() { this.exists = false; this.f = { id: uid(), ident: '', prenom: '', nom: '', niveau: this.niv() === 'all' ? NIVEAUX[0] : this.niv(), classe: '', tel: '', pay: Array(8).fill(0) }; }
  edit(x: Student) { this.exists = true; this.f = { ...x, pay: [...x.pay] }; }
  save() { if (this.f && (this.f.prenom.trim() || this.f.nom.trim())) { const v = this.s.saveStudent(this.f); this.a.provisionStudent(v); this.f = null; } }
}
