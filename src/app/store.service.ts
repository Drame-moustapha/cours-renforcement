import { Injectable, effect, inject, signal } from '@angular/core';
import { Config, Course, DEFAULT_TPL, Message, MOIS, Slot, Student, Teacher } from './models';
import { SEED } from './seed';
import { nextIdent, profIdent } from './ident';
import { Remote } from './remote.service';

const KEY = 'cr-angular-v2';
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

/** Source de vérité unique. En mode Firebase, chaque modification est aussi écrite dans Firestore. */
@Injectable({ providedIn: 'root' })
export class Store {
  private r = inject(Remote);
  students = signal<Student[]>(this.r.enabled ? [] : SEED);
  teachers = signal<Teacher[]>([]);
  slots = signal<Slot[]>([]);
  courses = signal<Course[]>([]);
  messages = signal<Message[]>([]);
  cfg = signal<Config>({ fees: {}, info: '' });
  toast = signal<{ t: string; k: 'ok' | 'err' } | null>(null);
  private tt?: number;

  constructor() {
    if (this.r.enabled) return;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        this.students.set(d.students ?? []); this.teachers.set(d.teachers ?? []); this.slots.set(d.slots ?? []);
        this.courses.set(d.courses ?? []); this.messages.set(d.messages ?? []); this.cfg.set(d.cfg ?? this.cfg());
      }
    } catch { /* données corrompues : valeurs initiales */ }
    const used = this.students().map(x => x.ident).filter(Boolean);
    this.students.update(l => l.map(x => { if (x.ident) return x; const i = nextIdent(x.prenom, x.nom, used); used.push(i); return { ...x, ident: i }; }));
    effect(() => {
      try { localStorage.setItem(KEY, JSON.stringify({ students: this.students(), teachers: this.teachers(), slots: this.slots(), courses: this.courses(), messages: this.messages(), cfg: this.cfg() })); } catch { /* indisponible */ }
    });
  }

  notify(t: string, k: 'ok' | 'err' = 'ok') { this.toast.set({ t, k }); clearTimeout(this.tt); this.tt = window.setTimeout(() => this.toast.set(null), 2600); }
  private push(col: string, id: string, d: unknown) { if (this.r.enabled) this.r.set(col, id, d).catch(() => this.notify('Enregistrement refusé ou hors ligne.', 'err')); }
  private drop(col: string, id: string) { if (this.r.enabled) this.r.del(col, id).catch(() => this.notify('Suppression refusée ou hors ligne.', 'err')); }

  fmt = (n: number) => Math.round(n).toLocaleString('fr-FR') + ' F';
  fee = (niveau: string) => this.cfg().fees[niveau] || 5000;
  amt = (s: Student, i: number) => Number(s.pay[i]) || 0;
  paid = (s: Student) => s.pay.reduce((t, v) => t + (Number(v) || 0), 0);
  due = (s: Student) => this.fee(s.niveau) * 8;
  rest = (s: Student) => Math.max(this.due(s) - this.paid(s), 0);
  /** 0 = payé, 1 = partiel, 2 = impayé */
  status = (s: Student, i: number): 0 | 1 | 2 => { const a = this.amt(s, i); return a >= this.fee(s.niveau) ? 0 : a > 0 ? 1 : 2; };

  saveStudent(s: Student): Student {
    const v = s.ident ? s : { ...s, ident: nextIdent(s.prenom, s.nom, this.students().map(x => x.ident)) };
    this.students.update(l => l.some(x => x.id === v.id) ? l.map(x => x.id === v.id ? v : x) : [...l, v]);
    this.push('students', v.id, v); this.notify('Élève enregistré'); return v;
  }
  remove(id: string) { this.students.update(l => l.filter(x => x.id !== id)); this.drop('students', id); this.notify('Élève supprimé'); }
  setPay(id: string, i: number, v: number) {
    const s = this.students().find(x => x.id === id); if (!s) return;
    const up = { ...s, pay: s.pay.map((x, k) => k === i ? v : x) };
    this.students.update(l => l.map(x => x.id === id ? up : x)); this.push('students', id, up); this.notify('Paiement enregistré');
  }
  replaceStudents(list: Student[]) {
    const old = this.students().map(x => x.id);
    this.students.set(list);
    if (this.r.enabled) { this.r.batchSet('students', list).catch(() => this.notify('Import refusé.', 'err')); old.filter(i => !list.some(x => x.id === i)).forEach(i => this.drop('students', i)); }
  }
  saveTeacher(t: Teacher): Teacher {
    const v = { ...t, ident: profIdent(t.prenom, t.nom, t.tel) };
    this.teachers.update(l => l.some(x => x.id === v.id) ? l.map(x => x.id === v.id ? v : x) : [...l, v]);
    this.push('teachers', v.id, v); this.notify('Professeur enregistré'); return v;
  }
  removeTeacher(id: string) { this.teachers.update(l => l.filter(x => x.id !== id)); this.drop('teachers', id); }
  addSlot(x: Slot) { this.slots.update(l => [...l, x]); this.push('slots', x.id, x); this.notify('Cours ajouté à l’emploi du temps'); }
  delSlot(id: string) { this.slots.update(l => l.filter(x => x.id !== id)); this.drop('slots', id); }
  saveCourse(c: Course) {
    const p = this.teachers().find(t => t.id === c.profId); const v = { ...c, profName: p ? `${p.prenom} ${p.nom}` : '' };
    this.courses.update(l => l.some(x => x.id === v.id) ? l.map(x => x.id === v.id ? v : x) : [...l, v]); this.push('courses', v.id, v); this.notify('Cours enregistré');
  }
  removeCourse(id: string) { this.courses.update(l => l.filter(x => x.id !== id)); this.drop('courses', id); this.notify('Cours supprimé'); }
  send(m: Message) { this.messages.update(l => [...l, m]); this.push('messages', m.id, m); }
  setCfg(c: Config) { this.cfg.set(c); this.push('config', 'main', c); }
  /** Envoie la base initiale (fichier Excel) vers Firestore. */
  async seedRemote() { await this.r.batchSet('students', SEED); }

  /* ---- WhatsApp (liens « click-to-chat ») ---- */
  waLink(tel: string, text: string) { let n = tel.replace(/\D/g, ''); if (n.length === 9) n = '221' + n; return `https://wa.me/${n}?text=` + encodeURIComponent(text); }
  relance(s: Student) {
    const mois = MOIS.filter((_, i) => this.status(s, i)).join(', ') || '—';
    return (this.cfg().tpl || DEFAULT_TPL).split('{prenom}').join(s.prenom).split('{nom}').join(s.nom).split('{reste}').join(this.fmt(this.rest(s))).split('{mois}').join(mois);
  }
  wa(s: Student) { return this.waLink(s.tel, this.relance(s)); }
}
