import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NIVEAUX, Teacher } from '../models';
import { Auth } from '../auth.service';
import { profIdent } from '../ident';
import { Store, uid } from '../store.service';
import { IconComponent } from '../icon.component';
import { PagerComponent, pageOf } from '../pager.component';

@Component({
  selector: 'app-profs', standalone: true, imports: [PagerComponent, IconComponent, FormsModule],
  template: `
  <div class="page"><div class="bar"><h1 style="flex:1">Professeurs</h1><button class="btn p" (click)="add()">+ Ajouter un professeur</button></div>
    <div class="tw"><table><thead><tr><th class="l">Professeur</th><th>Identifiant de connexion</th><th>Téléphone</th><th class="l">Matières</th><th class="l">Niveaux</th><th></th></tr></thead>
      <tbody>@for (t of paged(); track t.id) { <tr><td class="l"><b>{{ t.prenom }}</b> {{ t.nom }}</td><td><b>{{ t.ident }}</b></td><td>{{ t.tel }}</td>
        <td class="l">{{ t.matieres.join(', ') }}</td><td class="l">{{ t.niveaux.join(', ') }}</td>
        <td><button class="ic" (click)="edit(t)" aria-label="Modifier"><app-icon name="edit" [size]="16" /></button><button class="ic" (click)="del = t" aria-label="Supprimer"><app-icon name="trash" [size]="16" /></button></td></tr> }</tbody></table>
      @if (!s.teachers().length) { <div class="emp">Aucun professeur. Ajoutez-en un : son identifiant est créé automatiquement (initiales + téléphone).</div> }</div>
    <app-pager [total]="s.teachers().length" [(page)]="page" [(size)]="size" /></div>
  @if (f) { <div class="ov" (click)="f = null"><div class="md" (click)="$event.stopPropagation()">
    <h2>{{ f.prenom || f.nom ? 'Professeur' : 'Nouveau professeur' }}</h2>
    <label>Prénom</label><input [(ngModel)]="f.prenom"><label>Nom</label><input [(ngModel)]="f.nom">
    <label>Téléphone</label><input [(ngModel)]="f.tel" inputmode="tel">
    <label>Matières (séparées par des virgules)</label><input [(ngModel)]="mat" placeholder="Mathématiques, Physique">
    <label>Niveaux enseignés</label>@for (n of N; track n) { <label style="display:flex;gap:8px;align-items:center;margin:2px 0;color:var(--tx)"><input type="checkbox" style="width:auto" [checked]="f.niveaux.includes(n)" (change)="toggle(n)"> {{ n }}</label> }
    <p class="mut" style="font-size:.8rem">Identifiant : <b>{{ preview() }}</b></p>
    <div class="row"><button class="btn" (click)="f = null">Annuler</button><button class="btn p" (click)="save()">Enregistrer</button></div></div></div> }
  @if (del) { <div class="ov" (click)="del = null"><div class="md" (click)="$event.stopPropagation()"><h2>Supprimer {{ del.prenom }} {{ del.nom }} ?</h2>
    <div class="row"><button class="btn" (click)="del = null">Annuler</button><button class="btn p" (click)="s.removeTeacher(del.id); del = null">Supprimer</button></div></div></div> }`,
})
export class ProfsComponent {
  s = inject(Store); private a = inject(Auth); N = NIVEAUX; f: Teacher | null = null; del: Teacher | null = null; mat = '';
  page = signal(1); size = signal(10); paged = computed(() => pageOf(this.s.teachers(), this.page(), this.size()));
  add() { this.f = { id: uid(), ident: '', prenom: '', nom: '', tel: '', matieres: [], niveaux: [] }; this.mat = ''; }
  edit(t: Teacher) { this.f = { ...t, matieres: [...t.matieres], niveaux: [...t.niveaux] }; this.mat = t.matieres.join(', '); }
  toggle(n: string) { if (this.f) this.f.niveaux = this.f.niveaux.includes(n) ? this.f.niveaux.filter(x => x !== n) : [...this.f.niveaux, n]; }
  preview() { return this.f && this.f.tel ? profIdent(this.f.prenom, this.f.nom, this.f.tel) : '(saisissez le téléphone)'; }
  save() {
    if (!this.f || !this.f.prenom.trim() || !this.f.nom.trim() || this.f.tel.replace(/\D/g, '').length < 9) return;
    const v = this.s.saveTeacher({ ...this.f, matieres: this.mat.split(',').map(x => x.trim()).filter(Boolean) });
    this.a.provisionTeacher(v); this.f = null;
  }
}
