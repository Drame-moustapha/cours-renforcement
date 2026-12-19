import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CourseCardComponent } from '../course-card.component';
import { Course, NIVEAUX } from '../models';
import { Store, uid } from '../store.service';

@Component({
  selector: 'app-cours', standalone: true, imports: [FormsModule, CourseCardComponent],
  template: `
  <div class="page">
    <div class="bar"><div style="flex:1"><h1>Cours</h1><p class="sub">Matières enseignées, professeurs, horaires et supports de cours</p></div>
      <select [ngModel]="niv()" (ngModelChange)="niv.set($event)"><option value="all">Tous les niveaux</option>@for (n of N; track n) { <option [value]="n">{{ n }}</option> }</select>
      <button class="btn p" (click)="add()">+ Nouveau cours</button></div>
    <div class="grid2">@for (c of list(); track c.id) { <app-course [c]="c" [edit]="true" [stats]="true" (editC)="edit($event)" (del)="del = $event" /> }</div>
    @if (!list().length) { <div class="card emp">Aucun cours. Créez la première matière avec « + Nouveau cours ».</div> }
  </div>
  @if (f) { <div class="ov" (click)="f = null"><div class="md" (click)="$event.stopPropagation()">
    <h2>{{ exists ? 'Modifier le cours' : 'Nouveau cours' }}</h2>
    <label>Niveau</label><select [(ngModel)]="f.niveau">@for (n of N; track n) { <option [value]="n">{{ n }}</option> }</select>
    <label>Matière</label><input [(ngModel)]="f.matiere" placeholder="Mathématiques">
    <label>Professeur</label><select [(ngModel)]="f.profId"><option value="">— À définir —</option>@for (t of s.teachers(); track t.id) { <option [value]="t.id">{{ t.prenom }} {{ t.nom }}</option> }</select>
    <label>Description</label><input [(ngModel)]="f.description" placeholder="Algèbre, géométrie, exercices corrigés…">
    <label>Supports (une ligne par lien : Titre | https://…)</label><textarea style="width:100%;height:90px;font:inherit;border:1px solid var(--bd);border-radius:10px;padding:8px;background:var(--card);color:var(--tx)" [(ngModel)]="liens"></textarea>
    <div class="row"><button class="btn" (click)="f = null">Annuler</button><button class="btn p" (click)="save()">Enregistrer</button></div></div></div> }
  @if (del) { <div class="ov" (click)="del = null"><div class="md" (click)="$event.stopPropagation()"><h2>Supprimer « {{ del.matiere }} » ?</h2>
    <div class="row"><button class="btn" (click)="del = null">Annuler</button><button class="btn p" (click)="s.removeCourse(del.id); del = null">Supprimer</button></div></div></div> }`,
})
export class CoursComponent {
  s = inject(Store); N = NIVEAUX; niv = signal('all'); f: Course | null = null; del: Course | null = null; exists = false; liens = '';
  list = computed(() => this.s.courses().filter(c => this.niv() === 'all' || c.niveau === this.niv()).sort((a, b) => a.niveau.localeCompare(b.niveau) || a.matiere.localeCompare(b.matiere)));
  add() { this.exists = false; this.liens = ''; this.f = { id: uid(), niveau: this.niv() === 'all' ? NIVEAUX[0] : this.niv(), matiere: '', profId: '', profName: '', description: '', liens: [] }; }
  edit(c: Course) { this.exists = true; this.f = { ...c, liens: [...c.liens] }; this.liens = c.liens.map(l => `${l.titre} | ${l.url}`).join('\n'); }
  save() {
    if (!this.f || !this.f.matiere.trim()) return;
    const liens = this.liens.split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p.length >= 2 && /^https?:\/\//i.test(p[1])).map(p => ({ titre: p[0] || p[1], url: p[1] }));
    this.s.saveCourse({ ...this.f, matiere: this.f.matiere.trim(), liens }); this.f = null;
  }
}
