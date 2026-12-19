import { AfterViewChecked, Component, ElementRef, ViewChild, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from './auth.service';
import { Message, NIVEAUX } from './models';
import { Store, uid } from './store.service';
import { IconComponent } from './icon.component';

interface Room { id: string; label: string; icon: string; canWrite: boolean; }

@Component({
  selector: 'app-chat', standalone: true, imports: [IconComponent, FormsModule],
  template: `
  <div class="chat">
    <aside>
      <h3>Conversations</h3>
      @for (r of rooms(); track r.id) {
        <button [class.on]="r.id === room()?.id" (click)="cur.set(r.id)">
          <span class="ri"><app-icon [name]="r.icon" [size]="18" /></span><span class="rl"><b>{{ r.label }}</b><small>{{ preview(r.id) }}</small></span>
          @if (unread(r.id); as n) { <i class="nb">{{ n }}</i> }
        </button>
      } @empty { <p class="mut" style="padding:8px">Aucune conversation.</p> }
      @if (staff() && students().length) {
        <select class="new" (change)="start($event)"><option value="">+ Écrire à un élève…</option>@for (x of students(); track x.id) { <option [value]="x.id">{{ x.prenom }} {{ x.nom }}</option> }</select>
      }
    </aside>
    <section>
      @if (room(); as r) {
        <header><b class="mi"><app-icon [name]="r.icon" [size]="18" /> {{ r.label }}</b>@if (wa(); as w) { <a class="btn" [href]="w" target="_blank" rel="noopener"><app-icon name="message-circle" [size]="15" /> WhatsApp</a> }</header>
        <div class="msgs" #box>
          @for (m of thread(); track m.id) {
            <div class="b" [class.mine]="m.from === me()">
              @if (m.from !== me()) { <small class="who">{{ m.name }} · {{ roleLabel(m.role) }}</small> }
              <div class="t">{{ m.text }}</div><small class="tm">{{ time(m.ts) }}</small>
            </div>
          } @empty { <div class="emp">Aucun message pour le moment.</div> }
        </div>
        @if (r.canWrite) {
          <footer><textarea rows="1" maxlength="1000" placeholder="Écrire un message…" [(ngModel)]="text" (keydown.enter)="enter($event)"></textarea>
            <button class="btn p" (click)="send()" [disabled]="!text.trim()">Envoyer <app-icon name="send" [size]="15" /></button></footer>
        } @else { <footer class="ro">Canal en lecture seule : seuls l’administrateur et les professeurs y écrivent. Pour poser une question, utilisez « Équipe pédagogique ».</footer> }
      } @else { <div class="emp">Sélectionnez une conversation.</div> }
    </section>
  </div>`,
  styles: [`
    .chat{display:grid;grid-template-columns:270px 1fr;height:min(640px,calc(100vh - 170px));min-height:420px;background:var(--card);border:1px solid var(--bd);border-radius:16px;overflow:hidden;box-shadow:var(--sh)}
    aside{border-right:1px solid var(--bd);overflow:auto;padding:12px;display:flex;flex-direction:column;gap:4px}aside h3{margin:2px 6px 8px;font-size:.95rem}
    aside button{display:flex;gap:10px;align-items:center;text-align:left;border:0;background:none;color:var(--tx);padding:10px;border-radius:12px;cursor:pointer;font:inherit;position:relative}
    aside button:hover{background:var(--pri2)}aside button.on{background:var(--pri);color:#fff}
    .ri{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--pri2);flex:none}.on .ri{background:#ffffff2a}
    .rl{min-width:0;flex:1}.rl b{display:block;font-size:.9rem}.rl small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.7;font-size:.76rem}
    .nb{font-style:normal;background:var(--gold);color:#10261d;border-radius:999px;min-width:20px;height:20px;display:grid;place-items:center;font-size:.72rem;font-weight:700;padding:0 6px}
    .new{margin-top:6px;width:100%}
    section{display:flex;flex-direction:column;min-width:0}
    header{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--bd)}
    .msgs{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:8px;background:color-mix(in srgb,var(--pri) 4%,var(--card))}
    .b{max-width:76%;align-self:flex-start;background:var(--card);border:1px solid var(--bd);border-radius:14px 14px 14px 4px;padding:8px 12px}
    .b.mine{align-self:flex-end;background:var(--pri);color:#fff;border-color:var(--pri);border-radius:14px 14px 4px 14px}
    .who{display:block;font-weight:700;color:var(--pri);font-size:.74rem;margin-bottom:2px}.t{white-space:pre-wrap;overflow-wrap:anywhere}
    .tm{display:block;text-align:right;opacity:.65;font-size:.68rem;margin-top:2px}
    footer{display:flex;gap:8px;padding:12px;border-top:1px solid var(--bd);align-items:flex-end}footer textarea{flex:1;resize:none;max-height:110px}
    footer.ro{color:var(--mut);font-size:.85rem;justify-content:center}
    @media(max-width:760px){.chat{grid-template-columns:1fr;height:auto}aside{border-right:0;border-bottom:1px solid var(--bd);flex-direction:row;overflow:auto}aside h3,.new{display:none}aside button{flex:none}.msgs{min-height:320px;max-height:50vh}}`],
})
export class ChatComponent implements AfterViewChecked {
  s = inject(Store); a = inject(Auth); cur = signal(''); text = ''; extra = signal<string[]>([]);
  private seen = signal<Record<string, number>>({}); private len = 0;
  @ViewChild('box') box?: ElementRef<HTMLElement>;

  me = computed(() => this.a.session()?.refId ?? '');
  staff = computed(() => this.a.session()?.role !== 'student');
  students = computed(() => this.staff() ? [...this.s.students()].sort((x, y) => (x.prenom + x.nom).localeCompare(y.prenom + y.nom)) : []);
  private name = (id: string) => { const x = this.s.students().find(y => y.id === id); return x ? `${x.prenom} ${x.nom}` : 'Élève'; };
  rooms = computed<Room[]>(() => {
    const ses = this.a.session(); if (!ses) return [];
    const lvl = (n: string, w: boolean): Room => ({ id: 'lvl_' + n, label: 'Classe · ' + n, icon: 'users', canWrite: w });
    if (ses.role === 'student') {
      const st = this.s.students().find(x => x.id === ses.refId); if (!st) return [];
      return [{ id: 'dm_' + st.id, label: 'Équipe pédagogique', icon: 'graduation', canWrite: true }, lvl(st.niveau, false)];
    }
    const t = this.s.teachers().find(x => x.id === ses.refId);
    const nv = ses.role === 'admin' ? NIVEAUX.filter(n => this.s.students().some(x => x.niveau === n))
      : NIVEAUX.filter(n => t?.niveaux.includes(n) || this.s.slots().some(x => x.profId === t?.id && x.niveau === n));
    const dm = [...new Set([...this.s.messages().map(m => m.room).filter(r => r.startsWith('dm_')), ...this.extra()])]
      .map<Room>(r => ({ id: r, label: this.name(r.slice(3)), icon: 'message', canWrite: true }));
    return [...nv.map(n => lvl(n, true)), ...dm];
  });
  room = computed(() => this.rooms().find(r => r.id === this.cur()) ?? this.rooms()[0]);
  thread = computed(() => this.s.messages().filter(m => m.room === this.room()?.id).sort((x, y) => x.ts - y.ts));

  constructor() {
    try { this.seen.set(JSON.parse(localStorage.getItem('cr-seen-' + (this.a.session()?.refId ?? '')) ?? '{}')); } catch { /* ignoré */ }
    effect(() => {
      const r = this.room(); const last = Math.max(0, ...this.thread().map(m => m.ts));
      if (!r) return;
      untracked(() => {
        if ((this.seen()[r.id] ?? 0) >= last) return;
        const v = { ...this.seen(), [r.id]: last }; this.seen.set(v);
        try { localStorage.setItem('cr-seen-' + this.me(), JSON.stringify(v)); } catch { /* ignoré */ }
      });
    });
  }
  ngAfterViewChecked() { const n = this.thread().length; if (n !== this.len && this.box) { this.len = n; this.box.nativeElement.scrollTop = this.box.nativeElement.scrollHeight; } }

  unread = (id: string) => id === this.room()?.id ? 0 : this.s.messages().filter(m => m.room === id && m.from !== this.me() && m.ts > (this.seen()[id] ?? 0)).length;
  preview = (id: string) => { const l = this.s.messages().filter(m => m.room === id).sort((x, y) => y.ts - x.ts)[0]; return l ? l.text : 'Aucun message'; };
  roleLabel = (r: string) => r === 'admin' ? 'Administrateur' : r === 'prof' ? 'Professeur' : 'Élève';
  time = (ts: number) => new Date(ts).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  start(e: Event) { const v = (e.target as HTMLSelectElement).value; if (v) { this.extra.update(l => [...l, 'dm_' + v]); this.cur.set('dm_' + v); } (e.target as HTMLSelectElement).value = ''; }
  enter(e: Event) { const k = e as KeyboardEvent; if (!k.shiftKey) { k.preventDefault(); this.send(); } }
  send() {
    const r = this.room(), ses = this.a.session(), t = this.text.trim(); if (!r || !ses || !t || !r.canWrite) return;
    const m: Message = { id: uid(), room: r.id, from: ses.refId, name: ses.name, role: ses.role, text: t.slice(0, 1000), ts: Date.now() };
    this.s.send(m); this.text = '';
  }
  /** Lien WhatsApp associé à la conversation : groupe de la classe ou contact direct. */
  wa(): string | null {
    const r = this.room(); if (!r) return null; const c = this.s.cfg();
    if (r.id.startsWith('lvl_')) { const g = c.groups?.[r.id.slice(4)]; return g && /^https:\/\/chat\.whatsapp\.com\//.test(g) ? g : null; }
    if (this.a.session()?.role === 'student') return c.waAdmin ? this.s.waLink(c.waAdmin, 'Bonjour, je suis ' + this.a.session()!.name + '.') : null;
    const st = this.s.students().find(x => x.id === r.id.slice(3)); return st?.tel ? this.s.waLink(st.tel, 'Bonjour,') : null;
  }
}
