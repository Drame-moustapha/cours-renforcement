import { Injectable, inject } from '@angular/core';
import { MOIS, NIVEAUX, Student } from './models';
import { nextIdent } from './ident';
import { Store, uid } from './store.service';

const avecClasse = (n: string) => !['6 EME', '5 EME', '4 EME', '3 EME'].includes(n);
const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

/** Export / import Excel avec la même structure que votre fichier : un onglet par niveau. */
@Injectable({ providedIn: 'root' })
export class ExcelService {
  private s = inject(Store);

  async export() {
    const X = await import('xlsx'); const wb = X.utils.book_new();
    for (const n of NIVEAUX) {
      const aoa = [['Prenom', 'Nom', avecClasse(n) ? 'Classe' : 'Téléphone', ...MOIS, 'Identifiant'],
        ...this.s.students().filter(x => x.niveau === n).map(x => [x.prenom, x.nom, avecClasse(n) ? x.classe : x.tel, ...x.pay, x.ident])];
      const ws = X.utils.aoa_to_sheet(aoa);
      ws['!cols'] = [{ wch: 24 }, { wch: 18 }, { wch: 16 }, ...MOIS.map(() => ({ wch: 10 })), { wch: 12 }];
      X.utils.book_append_sheet(wb, ws, n);
    }
    X.writeFile(wb, 'Cours_de_renforcement_2026-2027.xlsx');
  }

  /** Remplace toute la base par le contenu du classeur. Retourne le nombre d’élèves lus. */
  async import(file: File): Promise<number> {
    const X = await import('xlsx'); const wb = X.read(await file.arrayBuffer(), { type: 'array' });
    const out: Student[] = [];
    for (const name of wb.SheetNames) {
      const niveau = NIVEAUX.find(n => norm(n) === norm(name)); if (!niveau) continue;
      const rows = X.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, defval: '' });
      for (const r of rows.slice(1)) {
        const p = String(r[0] ?? '').trim(), nm = String(r[1] ?? '').trim(); if (!p && !nm) continue;
        const c = String(r[2] ?? '').trim(), cl = avecClasse(niveau);
        out.push({ id: uid(), ident: String(r[11] ?? '').trim(), prenom: p, nom: nm, niveau, classe: cl ? c : '', tel: cl ? '' : c,
          pay: Array.from({ length: 8 }, (_, i) => Number(String(r[3 + i] ?? '').replace(/\s/g, '')) || 0) });
      }
    }
    const used = out.map(x => x.ident).filter(Boolean);
    out.forEach(x => { if (!x.ident) { x.ident = nextIdent(x.prenom, x.nom, used); used.push(x.ident); } });
    if (out.length) this.s.replaceStudents(out);
    return out.length;
  }
}
