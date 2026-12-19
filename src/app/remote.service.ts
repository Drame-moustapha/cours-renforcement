import { Injectable } from '@angular/core';
import { environment } from '../environments/environment';
import { Message, Role } from './models';

export const DOMAIN = '@cours-renforcement.app';
async function load() {
  const [a, au, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const app = a.initializeApp(environment.firebase);
  return { a, au, fs, auth: au.getAuth(app), db: fs.getFirestore(app) };
}
type FB = Awaited<ReturnType<typeof load>>;
export interface Profile { role: Role; refId: string; name: string; }
const clean = <T>(d: T): T => JSON.parse(JSON.stringify(d));

/** Couche Firebase (Authentification + Firestore). Inactive tant que la configuration est vide. */
@Injectable({ providedIn: 'root' })
export class Remote {
  enabled = !!environment.firebase.apiKey;
  private p?: Promise<FB>;
  private fb() { return (this.p ??= load()); }

  async restore(): Promise<string | null> {
    const f = await this.fb();
    return new Promise(res => { const off = f.au.onAuthStateChanged(f.auth, u => { off(); res(u?.uid ?? null); }); });
  }
  async signIn(n: string) { const f = await this.fb(); return (await f.au.signInWithEmailAndPassword(f.auth, n + DOMAIN, 'cr#' + n)).user.uid; }
  async signOut() { const f = await this.fb(); await f.au.signOut(f.auth); }
  async profile(uid: string): Promise<Profile | null> {
    const f = await this.fb(); const d = await f.fs.getDoc(f.fs.doc(f.db, 'users', uid));
    return d.exists() ? d.data() as Profile : null;
  }
  watchCol<T>(col: string, cb: (rows: T[]) => void): () => void {
    let off = () => {}, dead = false;
    this.fb().then(f => { if (!dead) off = f.fs.onSnapshot(f.fs.collection(f.db, col), s => cb(s.docs.map(d => ({ ...d.data(), id: d.id }) as unknown as T)), () => cb([])); });
    return () => { dead = true; off(); };
  }
  watchDoc<T>(col: string, id: string, cb: (row: T | null) => void): () => void {
    let off = () => {}, dead = false;
    this.fb().then(f => { if (!dead) off = f.fs.onSnapshot(f.fs.doc(f.db, col, id), s => cb(s.exists() ? ({ ...s.data(), id: s.id } as unknown as T) : null), () => cb(null)); });
    return () => { dead = true; off(); };
  }
  watchMessages(rooms: string[] | null, cb: (rows: Message[]) => void): () => void {
    let off = () => {}, dead = false;
    this.fb().then(f => {
      if (dead) return;
      const q = f.fs.query(f.fs.collection(f.db, 'messages'), ...(rooms ? [f.fs.where('room', 'in', rooms)] : []));
      off = f.fs.onSnapshot(q, s => cb(s.docs.map(d => ({ ...d.data(), id: d.id }) as unknown as Message)), () => cb([]));
    });
    return () => { dead = true; off(); };
  }
  async set(col: string, id: string, data: unknown) { const f = await this.fb(); await f.fs.setDoc(f.fs.doc(f.db, col, id), clean(data as object)); }
  async del(col: string, id: string) { const f = await this.fb(); await f.fs.deleteDoc(f.fs.doc(f.db, col, id)); }
  async batchSet(col: string, rows: { id: string }[]) {
    const f = await this.fb();
    for (let i = 0; i < rows.length; i += 400) {
      const b = f.fs.writeBatch(f.db);
      rows.slice(i, i + 400).forEach(r => b.set(f.fs.doc(f.db, col, r.id), clean(r)));
      await b.commit();
    }
  }
  /** Crée un compte de connexion sans déconnecter l’administrateur (application Firebase secondaire). */
  async createAccount(n: string, profile: Profile): Promise<string> {
    const f = await this.fb();
    const app = f.a.getApps().find(x => x.name === 'sec') ?? f.a.initializeApp(environment.firebase, 'sec');
    const auth2 = f.au.getAuth(app);
    try {
      const c = await f.au.createUserWithEmailAndPassword(auth2, n + DOMAIN, 'cr#' + n);
      await f.fs.setDoc(f.fs.doc(f.db, 'users', c.user.uid), profile);
      await f.au.signOut(auth2);
      return 'ok';
    } catch (e) { return (e as { code?: string }).code === 'auth/email-already-in-use' ? 'exists' : 'error'; }
  }
}
