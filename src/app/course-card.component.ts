import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Course } from './models';
import { Store } from './store.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-course', standalone: true, imports: [IconComponent],
  template: `
  <article class="card cc">
    <header><span class="tag">{{ c.niveau }}</span>@if (edit) { <span><button class="ic" (click)="editC.emit(c)" aria-label="Modifier"><app-icon name="edit" [size]="16" /></button><button class="ic" (click)="del.emit(c)" aria-label="Supprimer"><app-icon name="trash" [size]="16" /></button></span> }</header>
    <h3>{{ c.matiere }}</h3>
    @if (c.description) { <p class="mut d">{{ c.description }}</p> }
    <div class="meta"><span class="mi"><app-icon name="briefcase" [size]="15" /> {{ c.profName || 'Professeur à définir' }}</span>@if (stats) { <span class="mi"><app-icon name="users" [size]="15" /> {{ count() }} élève(s)</span> }</div>
    <div class="when">@for (x of slots(); track x.id) { <span class="chip">{{ x.jour }} · {{ x.deb }}–{{ x.fin }}{{ x.salle ? ' · ' + x.salle : '' }}</span> } @empty { <span class="mut">Horaires à venir</span> }</div>
    @if (c.liens.length) { <div class="liens">@for (l of c.liens; track l.url) { <a [href]="l.url" target="_blank" rel="noopener noreferrer"><app-icon name="paperclip" [size]="15" /> {{ l.titre }}</a> }</div> }
  </article>`,
  styles: [`
    .cc{display:flex;flex-direction:column;gap:8px;transition:transform .15s,box-shadow .15s}.cc:hover{transform:translateY(-2px)}
    header{display:flex;justify-content:space-between;align-items:center}h3{font-size:1.2rem;margin:0}.d{margin:0}
    .tag{background:var(--pri2);color:var(--pri);border-radius:999px;padding:2px 12px;font-size:.75rem;font-weight:700}
    .meta{display:flex;gap:14px;flex-wrap:wrap;font-size:.85rem;color:var(--mut)}
    .when{display:flex;flex-wrap:wrap;gap:6px}.chip{background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:3px 9px;font-size:.78rem}
    .liens{display:flex;flex-direction:column;gap:4px;border-top:1px solid var(--bd);padding-top:8px}.liens a{display:inline-flex;gap:6px;align-items:center;color:var(--pri);font-weight:600;text-decoration:none;font-size:.88rem}.liens a:hover{text-decoration:underline}`],
})
export class CourseCardComponent {
  @Input({ required: true }) c!: Course;
  @Input() edit = false; @Input() stats = false;
  @Output() editC = new EventEmitter<Course>(); @Output() del = new EventEmitter<Course>();
  private s = inject(Store);
  slots() { return this.s.slots().filter(x => x.niveau === this.c.niveau && x.matiere.trim().toLowerCase() === this.c.matiere.trim().toLowerCase()).sort((a, b) => a.deb.localeCompare(b.deb)); }
  count() { return this.s.students().filter(x => x.niveau === this.c.niveau).length; }
}
