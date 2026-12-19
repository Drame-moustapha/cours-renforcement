import { Injectable, inject, signal } from '@angular/core';
import { digits, key, loginKey, sha256 } from './ident';
import { Course, Session, Slot, Student, Teacher } from './models';
import { Profile, Remote } from './remote.service';
import { Store } from './store.service';

/** Empreinte de l’identifiant administrateur (mode local uniquement : le code n’apparaît pas en clair). */
const ADMIN_HASH = 'd0decc62b94ff1c06f2b164a550563065cb8e657a54ad9fe5bb86a7848524490';
const SK = 'cr-session';
const last9 = (t: string) => digits(t).slice(-9);

@Injectable({ providedIn: 'root' })
export class Auth {
  private s = inject(Store); private r = inject(Remote);
  session = signal<Session | null>(null);
  private offs: (() => void)[] = [];
  private done!: () => void;
  ready = new Promise<void>(res => (this.done = res));

  constructor() { this.init(); }
  private async init() {
    try {
      if (this.r.enabled) { const uid = await this.r.restore(); if (uid) await this.start(uid); }
      else { const j = sessionStorage.getItem(SK); if (j) this.session.set(JSON.parse(j)); }
    } catch { /* pas de session */ }
    this.done();
  }
  home() { const r = this.session()?.role; return r === 'prof' ? '/prof' : r === 'student' ? '/eleve' : r === 'admin' ? '/tableau-de-bord' : '/connexion'; }

  async login(input: string): Promise<string> {
    const n = loginKey(input); if (!n) return 'Saisissez votre identifiant ou votre numéro de téléphone.';
    if (this.r.enabled) {
      try { await this.start(await this.r.signIn(n)); return ''; } catch { return 'Identifiant introuvable ou accès refusé.'; }
    }
    if (await sha256(n) === ADMIN_HASH) return this.set({ role: 'admin', refId: 'admin', name: 'Sékou Sylla' });
    const t = this.s.teachers().find(x => key(x.ident) === n);
    if (t) return this.set({ role: 'prof', refId: t.id, name: `${t.prenom} ${t.nom}` });
    const c = this.s.students().filter(x => key(x.ident) === n || (n.length === 9 && /^\d+$/.test(n) && last9(x.tel) === n));
    if (c.length === 1) return this.set({ role: 'student', refId: c[0].id, name: `${c[0].prenom} ${c[0].nom}` });
    return c.length > 1 ? 'Ce numéro est partagé par plusieurs élèves : utilisez votre identifiant.' : 'Identifiant introuvable.';
  }
  private set(x: Session) { this.session.set(x); try { sessionStorage.setItem(SK, JSON.stringify(x)); } catch { /* ignoré */ } return ''; }

  private async start(uid: string) {
    const p = await this.r.profile(uid); if (!p) throw new Error('profil manquant');
    this.stop();
    const R = this.r, S = this.s;
    if (p.role === 'student') {
      let sub = false;
      this.offs.push(R.watchDoc<Student>('students', p.refId, x => {
        S.students.set(x ? [x] : []);
        if (x && !sub) { sub = true; this.offs.push(R.watchMessages(['lvl_' + x.niveau, 'dm_' + x.id], m => S.messages.set(m))); }
      }));
    } else {
      this.offs.push(R.watchCol<Student>('students', x => S.students.set(x)), R.watchCol<Teacher>('teachers', x => S.teachers.set(x)),
        R.watchMessages(null, m => S.messages.set(m)));
    }
    this.offs.push(R.watchCol<Slot>('slots', x => S.slots.set(x)), R.watchCol<Course>('courses', x => S.courses.set(x)),
      R.watchDoc<Record<string, unknown>>('config', 'main', x => { if (x) S.cfg.set({ ...x, fees: (x['fees'] as Record<string, number>) ?? {}, info: (x['info'] as string) ?? '' }); }));
    this.session.set({ role: p.role, refId: p.refId, name: p.name });
  }
  private stop() { this.offs.forEach(f => f()); this.offs = []; }

  async logout() {
    this.stop(); this.session.set(null); sessionStorage.removeItem(SK);
    if (this.r.enabled) { await this.r.signOut(); this.s.students.set([]); this.s.teachers.set([]); this.s.slots.set([]); this.s.courses.set([]); this.s.messages.set([]); }
  }

  /* ---- comptes de connexion (mode Firebase) ---- */
  async provisionStudent(s: Student): Promise<string[]> {
    if (!this.r.enabled) return [];
    const p: Profile = { role: 'student', refId: s.id, name: `${s.prenom} ${s.nom}` };
    const out = [await this.r.createAccount(key(s.ident), p)], d = last9(s.tel);
    if (d.length === 9 && this.s.students().filter(x => last9(x.tel) === d).length === 1) out.push(await this.r.createAccount(d, p));
    return out;
  }
  async provisionTeacher(t: Teacher): Promise<string[]> {
    return this.r.enabled ? [await this.r.createAccount(key(t.ident), { role: 'prof', refId: t.id, name: `${t.prenom} ${t.nom}` })] : [];
  }
  async syncAccounts(progress: (txt: string) => void) {
    let ok = 0, exists = 0, err = 0, i = 0; const all = [...this.s.students().map(x => () => this.provisionStudent(x)), ...this.s.teachers().map(x => () => this.provisionTeacher(x))];
    for (const f of all) {
      for (const r of await f()) r === 'ok' ? ok++ : r === 'exists' ? exists++ : err++;
      progress(`${++i} / ${all.length} traités…`); await new Promise(r => setTimeout(r, 120));
    }
    return `${ok} compte(s) créé(s), ${exists} déjà existant(s), ${err} erreur(s).`;
  }
}
